const { saveUser } = require('../services/supabaseService');
const { handleBotError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

/**
 * Maneja el comando /start: da la bienvenida y registra al usuario.
 */
async function startCommand(bot, msg) {
  const chatId = msg.chat.id;
  const user = msg.from;
  const firstName = user.first_name || 'amigo';

  try {
    await saveUser(user.id, {
      firstName: user.first_name,
      username: user.username,
      language: user.language_code || 'es',
    });
  } catch (error) {
    // El registro no debe impedir la bienvenida.
    logger.warn('[startCommand] No se pudo registrar al usuario:', error.message);
  }

  const welcomeMessage = `👋 ¡Hola ${firstName}! Soy Ancora, tu asistente para desglosar tareas.

¿Cómo funciono?
1️⃣ Me describes una tarea o meta
2️⃣ Yo la divido en pasos manejables
3️⃣ Tú los completas uno a uno

📝 Ejemplo: "Tengo que escribir un reporte"

Comandos:
/help - Ver todos los comandos
/upgrade - Ver planes PRO

¿Qué necesitas hacer hoy?`;

  try {
    await bot.sendMessage(chatId, welcomeMessage);
  } catch (error) {
    await handleBotError(bot, chatId, error, 'startCommand');
  }
}

module.exports = { startCommand };
