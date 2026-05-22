const { getUserTasks } = require('../services/supabaseService');
const { handleBotError } = require('../middleware/errorHandler');

/**
 * Comando /tasks - Lista las tareas del usuario.
 * Funcionalidad básica; se ampliará en el Sprint 2.
 */
async function tasksCommand(bot, msg) {
  const chatId = msg.chat.id;
  const userId = msg.from.id;

  try {
    const tasks = await getUserTasks(userId);

    if (!tasks || tasks.length === 0) {
      await bot.sendMessage(
        chatId,
        '📭 Aún no tienes tareas. Escríbeme una y la desgloso en pasos.'
      );
      return;
    }

    const list = tasks
      .slice(0, 10)
      .map((task, idx) => `${idx + 1}. ${task.title} — ${task.status}`)
      .join('\n');

    await bot.sendMessage(chatId, `📋 TUS TAREAS\n\n${list}`);
  } catch (error) {
    await handleBotError(bot, chatId, error, 'tasksCommand');
  }
}

module.exports = { tasksCommand };
