const { handleBotError } = require('../middleware/errorHandler');

/**
 * Comando /reminder - Placeholder para el Sprint 2.
 */
async function reminderCommand(bot, msg) {
  const chatId = msg.chat.id;
  try {
    await bot.sendMessage(
      chatId,
      '⏰ Los recordatorios llegan en el Sprint 2.\n' +
        'Por ahora puedes escribirme una tarea y la desgloso en pasos.'
    );
  } catch (error) {
    await handleBotError(bot, chatId, error, 'reminderCommand');
  }
}

module.exports = { reminderCommand };
