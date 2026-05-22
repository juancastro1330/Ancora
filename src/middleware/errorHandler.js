const logger = require('../utils/logger');

/**
 * Mensajes amigables para el usuario final segun el tipo de error.
 */
const USER_MESSAGES = {
  generic: '❌ Lo siento, tuve un problema. Intenta de nuevo.',
  timeout: '⏳ Estoy pensando... esto está tomando un momento. Intenta de nuevo en breve.',
  api: '🔗 Problema de conexión. Intenta de nuevo en 30 segundos.',
};

/**
 * Clasifica un error y devuelve un mensaje apto para mostrar al usuario.
 */
function friendlyMessage(error) {
  if (!error) return USER_MESSAGES.generic;

  const name = error.name || '';
  const message = error.message || '';
  const status = error.status || error.statusCode;

  if (name === 'AbortError' || /timeout/i.test(message)) {
    return USER_MESSAGES.timeout;
  }

  if (status === 429 || status >= 500 || /network|fetch|connect|ECONN/i.test(message)) {
    return USER_MESSAGES.api;
  }

  return USER_MESSAGES.generic;
}

/**
 * Envuelve la respuesta de un comando del bot capturando cualquier error
 * y respondiendo con un mensaje amigable.
 */
async function handleBotError(bot, chatId, error, context = 'bot') {
  logger.error(`[${context}]`, error && error.stack ? error.stack : error);
  try {
    await bot.sendMessage(chatId, friendlyMessage(error));
  } catch (sendError) {
    logger.error('[errorHandler] No se pudo enviar el mensaje de error:', sendError.message);
  }
}

/**
 * Middleware de errores de Express.
 */
function expressErrorHandler(err, req, res, next) {
  logger.error('[express]', err && err.stack ? err.stack : err);
  if (res.headersSent) {
    return next(err);
  }
  res.status(500).json({ error: 'Internal server error' });
}

module.exports = {
  USER_MESSAGES,
  friendlyMessage,
  handleBotError,
  expressErrorHandler,
};
