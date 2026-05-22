const { createClient } = require('@supabase/supabase-js');
const { config } = require('../config');
const logger = require('../utils/logger');

let cachedClient = null;

/**
 * Devuelve un cliente de Supabase (perezoso, para no romper los tests
 * cuando las variables de entorno no están definidas).
 */
function getClient() {
  if (!cachedClient) {
    cachedClient = createClient(config.supabase.url, config.supabase.key);
  }
  return cachedClient;
}

/**
 * Reintenta una operación asíncrona con backoff exponencial.
 */
async function withRetry(operation, { retries = 2, baseDelayMs = 300, label = 'supabase' } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        const delay = baseDelayMs * 2 ** attempt;
        logger.warn(`[${label}] Intento ${attempt + 1} falló, reintentando en ${delay}ms`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError;
}

/**
 * Crea o actualiza un usuario por su telegram_user_id.
 */
async function saveUser(telegramId, { firstName, username, language } = {}) {
  return withRetry(async () => {
    const { data, error } = await getClient()
      .from('users')
      .upsert(
        {
          telegram_user_id: telegramId,
          first_name: firstName,
          username,
          language: language || 'es',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'telegram_user_id' }
      )
      .select();

    if (error) throw error;
    return data && data[0];
  }, { label: 'saveUser' });
}

/**
 * Guarda una tarea y sus pasos.
 *
 * @param {number} telegramUserId
 * @param {object} breakdown - Resultado de claudeService.breakdownTask.
 * @returns {Promise<string>} id de la tarea creada.
 */
async function saveTask(telegramUserId, breakdown) {
  return withRetry(async () => {
    const client = getClient();

    const { data: taskData, error: taskError } = await client
      .from('tasks')
      .insert({
        user_id: telegramUserId,
        title: breakdown.task_title,
        description: breakdown.formatted_response,
        status: 'active',
      })
      .select();

    if (taskError) throw taskError;
    const taskId = taskData[0].id;

    if (breakdown.steps && breakdown.steps.length > 0) {
      const steps = breakdown.steps.map((step, idx) => ({
        task_id: taskId,
        step_number: step.number || idx + 1,
        title: step.title,
        description: step.description,
        estimated_duration: step.duration_minutes || 0,
      }));

      const { error: stepsError } = await client.from('task_steps').insert(steps);
      if (stepsError) throw stepsError;
    }

    return taskId;
  }, { label: 'saveTask' });
}

/**
 * Devuelve las tareas activas de un usuario (usado en Sprint 2).
 */
async function getUserTasks(telegramUserId) {
  return withRetry(async () => {
    const { data, error } = await getClient()
      .from('tasks')
      .select('*')
      .eq('user_id', telegramUserId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }, { label: 'getUserTasks' });
}

module.exports = {
  getClient,
  withRetry,
  saveUser,
  saveTask,
  getUserTasks,
};
