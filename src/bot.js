const TelegramBot = require('node-telegram-bot-api');
const { config } = require('./config');
const logger = require('./utils/logger');
const { handleBotError } = require('./middleware/errorHandler');
const { startCommand } = require('./commands/start');
const { helpCommand } = require('./commands/help');
const { reminderCommand } = require('./commands/reminder');
const { tasksCommand } = require('./commands/tasks');
const { processTaskInput } = require('./services/taskService');

let bot = null;

/**
 * Maneja un mensaje de texto libre interpretándolo como una tarea.
 */
async function handleTaskMessage(botInstance, msg) {
  const chatId = msg.chat.id;

  try {
    await botInstance.sendMessage(chatId, '🤔 Déjame desglosar eso para ti...');

    const result = await processTaskInput({ user: msg.from, text: msg.text });

    if (result.status === 'invalid') {
      await botInstance.sendMessage(chatId, result.message);
      return;
    }

    if (result.status === 'clarification') {
      await botInstance.sendMessage(chatId, result.message);
      return;
    }

    await botInstance.sendMessage(chatId, result.breakdown.formatted_response);
    await botInstance.sendMessage(
      chatId,
      '¿Listo para empezar? 💪\n/tasks - Ver tus tareas\n/upgrade - Ver planes PRO'
    );
  } catch (error) {
    await handleBotError(botInstance, chatId, error, 'handleTaskMessage');
  }
}

/**
 * Registra los handlers de un bot ya construido. Separado para poder
 * probarlo con un bot simulado en los tests.
 */
function registerHandlers(botInstance) {
  botInstance.onText(/^\/start\b/, (msg) => startCommand(botInstance, msg));
  botInstance.onText(/^\/help\b/, (msg) => helpCommand(botInstance, msg));
  botInstance.onText(/^\/reminder\b/, (msg) => reminderCommand(botInstance, msg));
  botInstance.onText(/^\/tasks\b/, (msg) => tasksCommand(botInstance, msg));

  botInstance.onText(/^\/upgrade\b/, (msg) => {
    botInstance
      .sendMessage(
        msg.chat.id,
        '⭐ Los planes PRO llegan en el Sprint 3. ¡Gracias por tu interés!'
      )
      .catch((err) => logger.error('[upgrade]', err.message));
  });

  // Cualquier otro mensaje de texto se interpreta como una tarea.
  botInstance.on('message', (msg) => {
    if (!msg.text) return; // Ignora stickers, fotos, etc.
    if (msg.text.startsWith('/')) return; // Los comandos ya tienen handler.
    handleTaskMessage(botInstance, msg);
  });

  botInstance.on('polling_error', (error) => {
    logger.error('[polling_error]', error.message);
  });

  return botInstance;
}

/**
 * Inicializa el bot de Telegram con polling.
 */
async function initializeBot() {
  bot = new TelegramBot(config.telegram.token, { polling: true });
  registerHandlers(bot);
  logger.info('Bot de Telegram inicializado (polling activo)');
  return bot;
}

module.exports = { initializeBot, registerHandlers, handleTaskMessage, getBot: () => bot };
