const { breakdownTask } = require('./claudeService');
const { saveUser, saveTask } = require('./supabaseService');
const logger = require('../utils/logger');

const MIN_TASK_LENGTH = 5;

/**
 * Orquesta el flujo completo de creación de una tarea:
 * 1. Valida la entrada del usuario.
 * 2. Registra/actualiza al usuario.
 * 3. Llama a Claude para desglosar la tarea.
 * 4. Persiste la tarea y sus pasos en Supabase.
 *
 * @param {object} params
 * @param {object} params.user - Datos del usuario de Telegram (msg.from).
 * @param {string} params.text - Texto de la tarea.
 * @returns {Promise<object>} { status, breakdown?, taskId?, message? }
 */
async function processTaskInput({ user, text }) {
  const description = (text || '').trim();

  if (description.length < MIN_TASK_LENGTH) {
    return {
      status: 'invalid',
      message:
        '✍️ Cuéntame un poco más. Describe tu tarea con al menos unas palabras ' +
        'para que pueda ayudarte a desglosarla.',
    };
  }

  const language = user.language_code || 'es';

  // Registrar al usuario (no bloquea el desglose si falla el guardado).
  try {
    await saveUser(user.id, {
      firstName: user.first_name,
      username: user.username,
      language,
    });
  } catch (error) {
    logger.warn('[taskService] No se pudo guardar el usuario:', error.message);
  }

  const breakdown = await breakdownTask(description, language);

  if (breakdown.needs_clarification) {
    return {
      status: 'clarification',
      breakdown,
      message: breakdown.formatted_response,
    };
  }

  let taskId = null;
  try {
    taskId = await saveTask(user.id, breakdown);
  } catch (error) {
    // El usuario igual recibe su desglose aunque falle la persistencia.
    logger.error('[taskService] No se pudo guardar la tarea:', error.message);
  }

  return {
    status: 'ok',
    breakdown,
    taskId,
    message: breakdown.formatted_response,
  };
}

module.exports = { processTaskInput, MIN_TASK_LENGTH };
