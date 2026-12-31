require("dotenv").config();
const http = require("http");
const https = require("https");
const urlMod = require("url");
const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  PermissionFlagsBits,
  ChannelType,
  PermissionsBitField,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
} = require("discord.js");
const { panelEmbed, panelRows, ticketPanelEmbed, ticketPanelRows, closeTicketRow } = require("./panel");

const TOKEN = process.env.DISCORD_TOKEN;
const SCRIPT_URL = process.env.SCRIPT_URL || "Script not configured.";
const AUTOPLAY_URL = process.env.AUTOPLAY_URL || SCRIPT_URL;
const PANEL_CHANNEL_ID = process.env.PANEL_CHANNEL_ID;
const TICKET_CATEGORY_ID = process.env.TICKET_CATEGORY_ID || "1585490635744608306";
const STAFF_ROLE_IDS = (process.env.STAFF_ROLE_IDS || "1585490411563262012,1585490421570867250,1585490447508181072,1585490456542711839").split(",").map(s => s.trim()).filter(Boolean);
const PORT = process.env.PORT || 10000;
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const SCRIPT_OWNER = "hopoffnn-collab";
const SCRIPT_REPO = "cc-hub";
const SCRIPT_PATH = "script.lua";
const PUBLIC_RAW = `https://raw.githubusercontent.com/${SCRIPT_OWNER}/${SCRIPT_REPO}/main/${SCRIPT_PATH}`;
const SCRIPT_KEY = process.env.SCRIPT_KEY || "nx9k2p7q4w";
const VALID_KEY = "9289";

if (!TOKEN) {
  console.error("Missing DISCORD_TOKEN");
  process.exit(1);
}

let SCRIPT_BODY = "";

function fetchScript() {
  return new Promise((resolve, reject) => {
    const url = new URL(PUBLIC_RAW);
    const opts = {
      hostname: url.hostname,
      path: url.pathname,
      headers: { "User-Agent": "cc-hub-bot" },
    };
    if (GITHUB_TOKEN) opts.headers.Authorization = `Bearer ${GITHUB_TOKEN}`;
    https.get(opts, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        if (res.statusCode === 200) resolve(data);
        else reject(new Error(`fetch ${res.statusCode}: ${data.slice(0, 200)}`));
      });
    }).on("error", reject);
  });
}

async function loadScript() {
  try {
    SCRIPT_BODY = await fetchScript();
    console.log("script loaded", SCRIPT_BODY.length);
  } catch (e) {
    console.warn("script fetch failed:", e.message);
  }
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
  partials: [Partials.Channel],
});

client.once("ready", async () => {
  console.log(`Logged in as ${client.user.tag}`);
  await loadScript();
  if (PANEL_CHANNEL_ID) {
    try {
      const ch = await client.channels.fetch(PANEL_CHANNEL_ID);
      if (ch && ch.isTextBased()) {
        await ch.send({ embeds: [panelEmbed()], components: panelRows() });
        console.log("Panel posted");
      }
    } catch (e) {
      console.warn("Panel auto-post failed:", e.message);
    }
  }
});

async function createTicket(interaction) {
  const guild = interaction.guild;
  const user = interaction.user;
  const existing = guild.channels.cache.find(c => c.topic === `ticket-${user.id}`);
  if (existing) {
    return interaction.reply({ content: `You already have a ticket: ${existing}`, ephemeral: true });
  }

  const overwrites = [
    { id: guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
    { id: user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory] },
    { id: client.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ManageChannels] },
  ];
  for (const rid of STAFF_ROLE_IDS) {
    overwrites.push({
      id: rid,
      allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory],
    });
  }

  const channel = await guild.channels.create({
    name: `ticket-${user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 90) || `ticket-${user.id}`,
    type: ChannelType.GuildText,
    parent: TICKET_CATEGORY_ID,
    topic: `ticket-${user.id}`,
    permissionOverwrites: overwrites,
  });

  await channel.send({
    content: `${user} — staff will assist you shortly.`,
    embeds: [
      new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle("Ticket Opened")
        .setDescription(`Opened by ${user}\nDescribe your issue below.`)
        .setFooter({ text: "Close with the button when done" }),
    ],
    components: closeTicketRow(),
  });

  return interaction.reply({ content: `Ticket created: ${channel}`, ephemeral: true });
}

client.on("interactionCreate", async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === "panel") {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
          return interaction.reply({ content: "Staff only.", ephemeral: true });
        }
        return interaction.reply({ embeds: [panelEmbed()], components: panelRows() });
      }
      if (interaction.commandName === "ticketpanel") {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
          return interaction.reply({ content: "Staff only.", ephemeral: true });
        }
        return interaction.reply({ embeds: [ticketPanelEmbed()], components: ticketPanelRows() });
      }
    }

    if (interaction.isButton()) {
      if (interaction.customId === "hub_script" || interaction.customId === "get_cchub") {
        return interaction.reply({ content: SCRIPT_URL, ephemeral: true });
      }
      if (interaction.customId === "get_autoplay") {
        return interaction.reply({ content: AUTOPLAY_URL, ephemeral: true });
      }
      if (interaction.customId === "redeem_key") {
        const modal = new ModalBuilder()
          .setCustomId("key_modal")
          .setTitle("Redeem Key");
        const input = new TextInputBuilder()
          .setCustomId("key_input")
          .setLabel("Enter your key")
          .setStyle(TextInputStyle.Short)
          .setRequired(true);
        modal.addComponents(new ActionRowBuilder().addComponents(input));
        return interaction.showModal(modal);
      }
      if (interaction.customId === "get_role") {
        return interaction.reply({ content: "Role assignment not configured.", ephemeral: true });
      }
      if (interaction.customId === "reset_hwid") {
        return interaction.reply({ content: "HWID reset not configured.", ephemeral: true });
      }
      if (interaction.customId === "open_ticket") {
        return createTicket(interaction);
      }
      if (interaction.customId === "close_ticket") {
        const ch = interaction.channel;
        if (!ch || !ch.topic || !ch.topic.startsWith("ticket-")) {
          return interaction.reply({ content: "Not a ticket channel.", ephemeral: true });
        }
        await interaction.reply({ content: "Closing ticket..." });
        setTimeout(() => ch.delete().catch(() => null), 2000);
      }
    }

    if (interaction.isModalSubmit() && interaction.customId === "key_modal") {
      const key = interaction.fields.getTextInputValue("key_input").trim();
      if (key === VALID_KEY) {
        return interaction.reply({ content: "Key accepted. Use **Get Autoplay Script** or **CC Hub Script**.", ephemeral: true });
      }
      return interaction.reply({ content: "Invalid key.", ephemeral: true });
    }
  } catch (err) {
    console.error(err);
    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: "Something broke.", ephemeral: true }).catch(() => null);
    }
  }
});

http.createServer((req, res) => {
  const parsed = urlMod.parse(req.url, true);
  const path = parsed.pathname;
  if (path === "/script.lua" || path === "/s") {
    if (parsed.query.k !== SCRIPT_KEY) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("not found");
    }
    if (!SCRIPT_BODY) {
      res.writeHead(503, { "Content-Type": "text/plain" });
      return res.end("script not ready");
    }
    res.writeHead(200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    });
    return res.end(SCRIPT_BODY);
  }
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("ok");
}).listen(PORT, () => {
  console.log("listening on", PORT);
});

client.login(TOKEN).then(() => {
  console.log("discord login promise resolved");
}).catch((err) => {
  console.error("discord login failed:", err);
});
