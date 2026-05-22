const { handleBotError } = require('../middleware/errorHandler');

/**
 * Maneja el comando /help: lista los comandos disponibles.
 */
async function helpCommand(bot, msg) {
  const chatId = msg.chat.id;

  const helpMessage = `📚 COMANDOS DISPONIBLES

/start - Bienvenida y registro
/help - Este mensaje
/tasks - Ver tus tareas (Sprint 2)
/reminder - Crear recordatorios (Sprint 2)
/upgrade - Ver planes PRO

💡 CÓMO USAR:
Solo escribe tu tarea en cualquier momento, por ejemplo:
• "Estudiar para el examen de mañana"
• "Limpiar el cuarto"
• "Preparar la presentación del lunes"

Yo la desgloso en 5-8 pasos específicos con tiempos estimados.

¿Preguntas? Escribe /help de nuevo.`;

  try {
    await bot.sendMessage(chatId, helpMessage);
  } catch (error) {
    await handleBotError(bot, chatId, error, 'helpCommand');
  }
}

module.exports = { helpCommand };
