const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require("discord.js");

function panelEmbed() {
  return new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle("CC Hub")
    .setDescription("Press **Get Script** for the current loadstring.")
    .setFooter({ text: "CC Hub · Script" });
}

function panelRows() {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("hub_script")
        .setLabel("Get Script")
        .setEmoji("📄")
        .setStyle(ButtonStyle.Primary)
    ),
  ];
}

function ticketPanelEmbed() {
  return new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle("Support Tickets")
    .setDescription("Need help? Press **Open Ticket** below.\nA private channel will be created for you and staff.")
    .setFooter({ text: "CC Hub · Tickets" });
}

function ticketPanelRows() {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("open_ticket")
        .setLabel("Open Ticket")
        .setEmoji("🎫")
        .setStyle(ButtonStyle.Success)
    ),
  ];
}

function closeTicketRow() {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("close_ticket")
        .setLabel("Close Ticket")
        .setEmoji("🔒")
        .setStyle(ButtonStyle.Danger)
    ),
  ];
}

module.exports = { panelEmbed, panelRows, ticketPanelEmbed, ticketPanelRows, closeTicketRow };
