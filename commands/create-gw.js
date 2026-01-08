const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('create-gw')
        .setDescription('Create a new giveaway')
        .addStringOption(option =>
            option.setName('prize')
                .setDescription('The prize for the giveaway')
                .setRequired(true))
        .addIntegerOption(option =>
            option.setName('winners')
                .setDescription('Number of winners')
                .setRequired(true)
                .setMinValue(1))
        .addStringOption(option =>
            option.setName('duration')
                .setDescription('Duration (e.g., 1s, 1m, 1h, 1d, 1w, 1mo, 2mo max)')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction, client) {
        const prize = interaction.options.getString('prize');
        const winners = interaction.options.getInteger('winners');
        const durationInput = interaction.options.getString('duration');

        // Parse duration
        const duration = parseDuration(durationInput);
        
        if (!duration) {
            return interaction.reply({
                content: '❌ Invalid duration format! Use formats like: 1s, 1m, 1h, 1d, 2d, 1w, 2w, 3w, 1mo, 2mo (maximum)',
                ephemeral: true
            });
        }

        // Maximum duration check (2 months)
        const maxDuration = 2 * 30 * 24 * 60 * 60 * 1000; // 2 months in milliseconds
        if (duration > maxDuration) {
            return interaction.reply({
                content: '❌ Duration cannot exceed 2 months!',
                ephemeral: true
            });
        }

        // Calculate end time
        const endTime = Date.now() + duration;
        const endTimestamp = Math.floor(endTime / 1000);

        // Create giveaway embed
        const giveawayEmbed = new EmbedBuilder()
            .setColor('#FF69B4')
            .setTitle('🎉 GIVEAWAY 🎉')
            .setDescription(`**Prize:** ${prize}\n**Winners:** ${winners}\n**Ends:** <t:${endTimestamp}:R> (<t:${endTimestamp}:F>)`)
            .setFooter({ text: 'React with 🎉 to enter!' })
            .setTimestamp(endTime);

        // Send giveaway message
        const giveawayMessage = await interaction.reply({
            embeds: [giveawayEmbed],
            fetchReply: true
        });

        // Add reaction
        await giveawayMessage.react('🎉');

        // Store giveaway data
        const giveawayData = {
            messageId: giveawayMessage.id,
            channelId: interaction.channel.id,
            guildId: interaction.guild.id,
            prize: prize,
            winners: winners,
            endTime: endTime,
            hostId: interaction.user.id
        };

        client.giveaways.set(giveawayMessage.id, giveawayData);

        // Set timeout to end giveaway
        setTimeout(async () => {
            await endGiveaway(client, giveawayData);
        }, duration);
    },
};

/**
 * Parse duration string to milliseconds
 * Supports: 1s, 1m, 1h, 1d, 2d, 1w, 2w, 3w, 1mo, 2mo
 */
function parseDuration(input) {
    const regex = /^(\d+)(s|m|h|d|w|mo|month)$/i;
    const match = input.toLowerCase().match(regex);

    if (!match) return null;

    const value = parseInt(match[1]);
    const unit = match[2];

    const multipliers = {
        's': 1000,                      // seconds
        'm': 60 * 1000,                 // minutes
        'h': 60 * 60 * 1000,            // hours
        'd': 24 * 60 * 60 * 1000,       // days
        'w': 7 * 24 * 60 * 60 * 1000,   // weeks
        'mo': 30 * 24 * 60 * 60 * 1000, // months (approximate)
        'month': 30 * 24 * 60 * 60 * 1000 // months (approximate)
    };

    return value * multipliers[unit];
}

/**
 * End the giveaway and select winners
 */
async function endGiveaway(client, giveawayData) {
    try {
        const channel = await client.channels.fetch(giveawayData.channelId);
        if (!channel) return;

        const message = await channel.messages.fetch(giveawayData.messageId);
        if (!message) return;

        // Get all reactions
        const reaction = message.reactions.cache.get('🎉');
        if (!reaction) {
            const noEntriesEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('🎉 Giveaway Ended')
                .setDescription(`**Prize:** ${giveawayData.prize}\n\n❌ No valid entries!`)
                .setTimestamp();

            await message.edit({ embeds: [noEntriesEmbed] });
            await channel.send('❌ Giveaway ended with no valid entries!');
            client.giveaways.delete(giveawayData.messageId);
            return;
        }

        // Fetch users who reacted (excluding bots)
        const users = await reaction.users.fetch();
        const entries = users.filter(user => !user.bot);

        if (entries.size === 0) {
            const noEntriesEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('🎉 Giveaway Ended')
                .setDescription(`**Prize:** ${giveawayData.prize}\n\n❌ No valid entries!`)
                .setTimestamp();

            await message.edit({ embeds: [noEntriesEmbed] });
            await channel.send('❌ Giveaway ended with no valid entries!');
            client.giveaways.delete(giveawayData.messageId);
            return;
        }

        // Select random winners
        const winnersCount = Math.min(giveawayData.winners, entries.size);
        const entriesArray = Array.from(entries.values());
        const winners = [];

        for (let i = 0; i < winnersCount; i++) {
            const randomIndex = Math.floor(Math.random() * entriesArray.length);
            winners.push(entriesArray[randomIndex]);
            entriesArray.splice(randomIndex, 1);
        }

        // Update embed
        const endedEmbed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('🎉 Giveaway Ended!')
            .setDescription(`**Prize:** ${giveawayData.prize}\n**Winner(s):** ${winners.map(w => w.toString()).join(', ')}`)
            .setFooter({ text: 'Giveaway has ended!' })
            .setTimestamp();

        await message.edit({ embeds: [endedEmbed] });

        // Announce winners
        await channel.send({
            content: `🎊 Congratulations ${winners.map(w => w.toString()).join(', ')}! You won **${giveawayData.prize}**!`
        });

        // Remove from active giveaways
        client.giveaways.delete(giveawayData.messageId);

    } catch (error) {
        console.error('Error ending giveaway:', error);
    }
}
