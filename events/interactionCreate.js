const { Events, Collection, MessageFlags } = require('discord.js');

module.exports = {
	name: Events.InteractionCreate,
	async execute(interaction) {
		if (!interaction.isChatInputCommand()) return;

		const command = interaction.client.commands.get(interaction.commandName);

		if (!command) {
			console.error(`Nenhum comando ${interaction.commandName} foi encontrado.`);
			return;
		}

        // Cooldown handling
        const { cooldowns } = interaction.client;

        if (!cooldowns.has(command.data.name)) {
            cooldowns.set(command.data.name, new Collection());
        }

        const now = Date.now();
        const timestamps = cooldowns.get(command.data.name);
        const defaultCooldownDuration = 3;
        const cooldownAmount = (command.cooldown ?? defaultCooldownDuration) * 1_000;

        if (timestamps.has(interaction.user.id)) {
            const expirationTime = timestamps.get(interaction.user.id) + cooldownAmount;
            const expiredTimestamp = Math.round(expirationTime / 1_000);
            return interaction.reply({
                content: `Por favor aguarde, seu comando de \`${command.data.name}\` está em recarga. Você poderá usá-lo novamente em ${expiredTimestamp - Math.round(now / 1_000)} segundos.`,
                flags: MessageFlags.Ephemeral,
            });
        }

        timestamps.set(interaction.user.id, now);
        setTimeout(() => timestamps.delete(interaction.user.id), cooldownAmount);
        // End cooldown handling

		try {
			await command.execute(interaction);
		} catch (error) {
			console.error(error);
			if (interaction.replied || interaction.deferred) {
				await interaction.followUp({
					content: 'Houve um erro ao executar este comando!',
					flags: MessageFlags.Ephemeral,
				});
			} else {
				await interaction.reply({
					content: 'Houve um erro ao executar este comando!',
					flags: MessageFlags.Ephemeral,
				});
			}
		}
	},
};