let mockResult;

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => {
    const builder = {};
    ['upsert', 'insert', 'select', 'eq', 'order', 'limit'].forEach((m) => {
      builder[m] = jest.fn(() => builder);
    });
    builder.then = (resolve) => resolve(mockResult);
    return { from: jest.fn(() => builder) };
  }),
}));

const { saveUser, saveTask, getUserTasks } = require('../src/services/supabaseService');

describe('supabaseService', () => {
  test('saveUser hace upsert del usuario y devuelve el registro', async () => {
    mockResult = { data: [{ id: 1, telegram_user_id: 999 }], error: null };

    const user = await saveUser(999, { firstName: 'Test', language: 'es' });

    expect(user.telegram_user_id).toBe(999);
  });

  test('saveTask guarda la tarea y sus pasos, devolviendo el id', async () => {
    mockResult = { data: [{ id: 'task-abc' }], error: null };

    const taskId = await saveTask(999, {
      task_title: 'Escribir reporte',
      formatted_response: 'texto...',
      steps: [
        { number: 1, title: 'PASO 1', description: 'desc', duration_minutes: 15 },
      ],
    });

    expect(taskId).toBe('task-abc');
  });

  test('getUserTasks devuelve la lista de tareas', async () => {
    mockResult = { data: [{ id: 't1', title: 'Tarea' }], error: null };

    const tasks = await getUserTasks(999);

    expect(tasks).toHaveLength(1);
    expect(tasks[0].title).toBe('Tarea');
  });

  test('propaga el error de Supabase tras agotar reintentos', async () => {
    mockResult = { data: null, error: new Error('db down') };

    await expect(getUserTasks(999)).rejects.toThrow('db down');
  });
});
