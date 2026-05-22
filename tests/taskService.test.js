jest.mock('../src/services/claudeService');
jest.mock('../src/services/supabaseService');

const claudeService = require('../src/services/claudeService');
const supabaseService = require('../src/services/supabaseService');
const { processTaskInput } = require('../src/services/taskService');
const { tasksCommand } = require('../src/commands/tasks');
const { reminderCommand } = require('../src/commands/reminder');
const { initializeDB } = require('../src/db/init');
const { buildTelegramMessage } = require('./fixtures/mockResponses');

function fakeBot() {
  return { sendMessage: jest.fn().mockResolvedValue({}) };
}

const baseUser = { id: 999, first_name: 'Test', language_code: 'es' };

describe('taskService.processTaskInput', () => {
  beforeEach(() => jest.clearAllMocks());

  test('rechaza tareas demasiado cortas sin llamar a Claude', async () => {
    const result = await processTaskInput({ user: baseUser, text: 'hi' });

    expect(result.status).toBe('invalid');
    expect(claudeService.breakdownTask).not.toHaveBeenCalled();
  });

  test('procesa una tarea válida: registra usuario, desglosa y guarda', async () => {
    claudeService.breakdownTask.mockResolvedValue({
      needs_clarification: false,
      task_title: 'Escribir un reporte',
      steps: [{ number: 1, title: 'P1' }],
      formatted_response: 'desglose...',
    });
    supabaseService.saveUser.mockResolvedValue({ id: 1 });
    supabaseService.saveTask.mockResolvedValue('task-1');

    const result = await processTaskInput({
      user: baseUser,
      text: 'Tengo que escribir un reporte',
    });

    expect(result.status).toBe('ok');
    expect(result.taskId).toBe('task-1');
    expect(supabaseService.saveUser).toHaveBeenCalled();
    expect(supabaseService.saveTask).toHaveBeenCalled();
  });

  test('devuelve estado de aclaración cuando la tarea es vaga', async () => {
    claudeService.breakdownTask.mockResolvedValue({
      needs_clarification: true,
      formatted_response: '❓ ACLARACIÓN: ¿más detalles?',
      steps: [],
    });
    supabaseService.saveUser.mockResolvedValue({});

    const result = await processTaskInput({ user: baseUser, text: 'algo random' });

    expect(result.status).toBe('clarification');
    expect(supabaseService.saveTask).not.toHaveBeenCalled();
  });

  test('entrega el desglose aunque falle el guardado en Supabase', async () => {
    claudeService.breakdownTask.mockResolvedValue({
      needs_clarification: false,
      task_title: 'Tarea',
      steps: [],
      formatted_response: 'desglose...',
    });
    supabaseService.saveUser.mockResolvedValue({});
    supabaseService.saveTask.mockRejectedValue(new Error('db down'));

    const result = await processTaskInput({ user: baseUser, text: 'Una tarea válida' });

    expect(result.status).toBe('ok');
    expect(result.taskId).toBeNull();
  });
});

describe('comando /tasks', () => {
  beforeEach(() => jest.clearAllMocks());

  test('muestra las tareas del usuario', async () => {
    supabaseService.getUserTasks.mockResolvedValue([
      { title: 'Tarea A', status: 'active' },
    ]);
    const bot = fakeBot();

    await tasksCommand(bot, buildTelegramMessage('/tasks'));

    expect(bot.sendMessage.mock.calls[0][1]).toContain('Tarea A');
  });

  test('avisa cuando no hay tareas', async () => {
    supabaseService.getUserTasks.mockResolvedValue([]);
    const bot = fakeBot();

    await tasksCommand(bot, buildTelegramMessage('/tasks'));

    expect(bot.sendMessage.mock.calls[0][1]).toMatch(/no tienes tareas/i);
  });
});

describe('comando /reminder', () => {
  test('responde con el placeholder del Sprint 2', async () => {
    const bot = fakeBot();

    await reminderCommand(bot, buildTelegramMessage('/reminder'));

    expect(bot.sendMessage.mock.calls[0][1]).toMatch(/Sprint 2/i);
  });
});

describe('initializeDB', () => {
  beforeEach(() => jest.clearAllMocks());

  test('devuelve true cuando la conexión es correcta', async () => {
    supabaseService.getClient.mockReturnValue({
      from: () => ({ select: () => ({ limit: () => Promise.resolve({ error: null }) }) }),
    });

    await expect(initializeDB()).resolves.toBe(true);
  });

  test('devuelve false si la tabla no existe', async () => {
    supabaseService.getClient.mockReturnValue({
      from: () => ({
        select: () => ({ limit: () => Promise.resolve({ error: { message: 'no table' } }) }),
      }),
    });

    await expect(initializeDB()).resolves.toBe(false);
  });
});
