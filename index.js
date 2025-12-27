const express = require('express');
const { 
    Client, 
    GatewayIntentBits, 
    EmbedBuilder, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    ModalBuilder, 
    TextInputBuilder, 
    TextInputStyle, 
    InteractionType 
} = require('discord.js');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

// --- CONFIGURATION ---
const BOT_TOKEN = 'MTQ1NDQ2NjAxMzQ1MzM1NzA3Ng.GJLznD.gWdN7O95gSbkCrBXa82yonx3qqQWqfD6qWu1is';
const APP_CHANNEL_ID = '1439577106089644066'; 
const LOG_CHANNEL_ID = '1439577104063664313'; 
const INTERVIEW_ROLE_ID = '1439577101522173958'; 

// --- ASSETS (Distinct Images) ---
// Acceptance Assets
const BANNER_ACCEPTED = 'https://cdn.discordapp.com/attachments/1442517496275009597/1454476062565204020/down_south_20251227_193750_0000.jpg?ex=695139e4&is=694fe864&hm=644e96f6008ad6b2ec55e0ceb3058f33beff84da71e3b8894ddce126da47435e&'; 
const ICON_ACCEPTED = 'https://cdn-icons-png.flaticon.com/512/4315/4315445.png';    

// Rejection Assets
const BANNER_DECLINED = 'https://cdn.discordapp.com/attachments/1442517496275009597/1454476431383072894/down_south_20251227_193934_0000.jpg?ex=69513a3c&is=694fe8bc&hm=e3dac5f58aa304435b4cf7364f885cd076572b0a562b9ed2b8df0b6ff35593e5&'; // Rejection specific banner
const ICON_DECLINED = 'https://cdn-icons-png.flaticon.com/512/10621/10621089.png';    

// Submission Assets
const BANNER_REVIEW = 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRTUHzd4aHLBUbnw2I-wLVPmVW9PUEosxg8gA&s'; 

// --- CLIENT SETUP ---
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ] 
});

// --- BOT READY EVENT ---
client.on('ready', () => {
    console.log(`SKYLINE RP Bot logged in as ${client.user.tag}`);
    client.user.setActivity('Whitelist Applications', { type: 'WATCHING' });
});

// --- INTERACTION HANDLING ---
client.on('interactionCreate', async (interaction) => {
    try {
        if (interaction.isButton()) {
            const [action, userId] = (interaction.customId || '').split('_');
            if (!action || !userId) return interaction.reply({ content: "Invalid button data!", ephemeral: true });

            const guild = interaction.guild;
            const logChannel = client.channels.cache.get(LOG_CHANNEL_ID);

            if (!guild || !logChannel) return interaction.reply({ content: "Guild or log channel not found!", ephemeral: true });

            if (action === 'accept') {
                let roleStatus = "";
                const member = await guild.members.fetch(userId).catch(() => null);
                if (member) {
                    await member.roles.add(INTERVIEW_ROLE_ID).catch(() => null);
                    roleStatus = "\n\n> ✅ **Interview access has been granted.**";
                }

                const acceptEmbed = new EmbedBuilder()
                    .setAuthor({ name: "SKYLINE RP | ADMISSION OFFICE", iconURL: ICON_ACCEPTED })
                    .setTitle("APPLICATION SUCCESSFULLY APPROVED")
                    .setDescription(
                        `Dear <@${userId}>,\n\n` +
                        `We are pleased to inform you that after reviewing your background and credentials, our team has decided to **APPROVE** your application for the Skyline RP community.\n\n` +
                        `**Next Steps:**\n` +
                        `1. Please head over to the <#${APP_CHANNEL_ID}> channel.\n` +
                        `2. Wait for a Staff member to contact you for a brief verbal orientation.\n` +
                        `3. Ensure your microphone is configured correctly.${roleStatus}`
                    )
                    .setColor(0x2ECC71) 
                    .setThumbnail(member?.displayAvatarURL() || ICON_ACCEPTED) 
                    .setImage(BANNER_ACCEPTED) // Using the acceptance banner
                    .setFooter({ text: `Verification System | Processed by ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
                    .setTimestamp();

                await logChannel.send({ content: `<@${userId}>`, embeds: [acceptEmbed], allowedMentions: { users: [userId] } });
                await interaction.update({ content: `✅ Application Approved by ${interaction.user.tag}`, components: [] });
            }

            if (action === 'decline') {
                const modal = new ModalBuilder()
                    .setCustomId(`decline_modal_${userId}`)
                    .setTitle('Application Feedback');

                const reasonInput = new TextInputBuilder()
                    .setCustomId('decline_reason')
                    .setLabel("Rejection Reason")
                    .setStyle(TextInputStyle.Paragraph)
                    .setPlaceholder("Explain why the application was not accepted...")
                    .setRequired(true);

                modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
                await interaction.showModal(modal);
            }
        }

        if (interaction.type === InteractionType.ModalSubmit && interaction.customId.startsWith('decline_modal_')) {
            const userId = interaction.customId.split('_')[2];
            const reason = interaction.fields.getTextInputValue('decline_reason');
            const logChannel = client.channels.cache.get(LOG_CHANNEL_ID);

            if (!logChannel) return interaction.reply({ content: "Log channel not found!", ephemeral: true });

            const declineEmbed = new EmbedBuilder()
                .setAuthor({ name: "SKYLINE RP | ADMISSION OFFICE", iconURL: ICON_DECLINED })
                .setTitle("APPLICATION DECISION NOTICE")
                .setDescription(
                    `Hello <@${userId}>,\n\n` +
                    `Thank you for your interest in Skyline RP. Unfortunately, we are unable to accept your application at this time.\n\n` +
                    `**Feedback from our Staff:**\n` +
                    `> *${reason}*\n\n` +
                    `You are welcome to re-apply once the issues mentioned above have been addressed. Good luck with your future endeavors.`
                )
                .setColor(0xE74C3C) 
                .setThumbnail(ICON_DECLINED)
                .setImage(BANNER_DECLINED) // Using the distinct rejection banner
                .setFooter({ text: `Verification System | Decision by ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
                .setTimestamp();

            await logChannel.send({ content: `<@${userId}>`, embeds: [declineEmbed], allowedMentions: { users: [userId] } });
            await interaction.update({ content: `❌ Declined by ${interaction.user.tag}\n**Reason:** ${reason}`, components: [] });
        }
    } catch (error) {
        console.error("Interaction Error:", error);
    }
});

// --- WEB SUBMISSION ENDPOINT ---
app.post('/submit', async (req, res) => {
    try {
        const data = req.body;
        const channel = client.channels.cache.get(APP_CHANNEL_ID);
        if (!channel) return res.status(500).json({ error: "Channel not found" });

        const embed = new EmbedBuilder()
            .setAuthor({ name: "Staff Review Required", iconURL: 'https://cdn-icons-png.flaticon.com/512/1022/1022215.png' })
            .setTitle("🛡️ New Whitelist Submission")
            .setColor(0x3498DB)
            .setImage(BANNER_REVIEW)
            .addFields(
                { name: "👤 Identity", value: `**Name:** ${data.full_name}\n**DOB:** ${data.dob}\n**TZ:** ${data.timezone}`, inline: true },
                { name: "🔗 Discord/Steam", value: `**User:** ${data.discord_user}\n**ID:** ${data.discord_id}\n**Steam:** ${data.steam_name}`, inline: true },
                { name: "🎮 Experience", value: `\`\`\`${data.rp_exp || "N/A"}\`\`\``, inline: false },
                { name: "✅ Check", value: `Rules: ${data.rules_read} | Agreed: ${data.agree}`, inline: true }
            )
            .setTimestamp();

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`accept_${data.discord_id}`).setLabel('Approve').setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId(`decline_${data.discord_id}`).setLabel('Decline').setStyle(ButtonStyle.Danger)
        );

        await channel.send({ embeds: [embed], components: [row] });
        res.status(200).json({ message: "Success" });
    } catch (error) {
        console.error("Submit Error:", error);
        res.status(500).json({ error: "Failed" });
    }
});

// --- LOGIN BOT AND START SERVER ---
client.login(BOT_TOKEN);
app.listen(process.env.PORT || 3000, () => console.log("SKYLINE RP Server online"));