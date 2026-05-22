jest.mock('../src/services/supabaseService');
jest.mock('../src/services/taskService');

const supabaseService = require('../src/services/supabaseService');
const taskService = require('../src/services/taskService');
const { startCommand } = require('../src/commands/start');
const { helpCommand } = require('../src/commands/help');
const { handleTaskMessage } = require('../src/bot');
const { friendlyMessage } = require('../src/middleware/errorHandler');
const { validBreakdownText, buildTelegramMessage } = require('./fixtures/mockResponses');

function fakeBot() {
  return { sendMessage: jest.fn().mockResolvedValue({}) };
}

describe('/start', () => {
  beforeEach(() => jest.clearAllMocks());

  test('registra al usuario en la base de datos', async () => {
    supabaseService.saveUser.mockResolvedValue({ id: 1 });
    const bot = fakeBot();
    const msg = buildTelegramMessage('/start');

    await startCommand(bot, msg);

    expect(supabaseService.saveUser).toHaveBeenCalledWith(
      999,
      expect.objectContaining({ firstName: 'Test', language: 'es' })
    );
    expect(bot.sendMessage).toHaveBeenCalledWith(555, expect.stringContaining('Ancora'));
  });

  test('da la bienvenida aunque falle el registro', async () => {
    supabaseService.saveUser.mockRejectedValue(new Error('db down'));
    const bot = fakeBot();

    await startCommand(bot, buildTelegramMessage('/start'));

    expect(bot.sendMessage).toHaveBeenCalledWith(555, expect.stringContaining('Hola'));
  });
});

describe('/help', () => {
  test('devuelve la lista de comandos', async () => {
    const bot = fakeBot();

    await helpCommand(bot, buildTelegramMessage('/help'));

    const sent = bot.sendMessage.mock.calls[0][1];
    expect(sent).toContain('/start');
    expect(sent).toContain('/help');
    expect(sent).toContain('COMANDOS');
  });
});

describe('texto libre como tarea', () => {
  beforeEach(() => jest.clearAllMocks());

  test('procesa una tarea válida y envía el desglose', async () => {
    taskService.processTaskInput.mockResolvedValue({
      status: 'ok',
      breakdown: { formatted_response: validBreakdownText },
      taskId: 'task-123',
    });
    const bot = fakeBot();

    await handleTaskMessage(bot, buildTelegramMessage('Tengo que escribir un reporte'));

    expect(taskService.processTaskInput).toHaveBeenCalled();
    const messages = bot.sendMessage.mock.calls.map((c) => c[1]);
    expect(messages.some((m) => m.includes('DESGLOSE'))).toBe(true);
  });

  test('rechaza una tarea demasiado corta', async () => {
    taskService.processTaskInput.mockResolvedValue({
      status: 'invalid',
      message: '✍️ Cuéntame un poco más.',
    });
    const bot = fakeBot();

    await handleTaskMessage(bot, buildTelegramMessage('hi'));

    expect(bot.sendMessage).toHaveBeenLastCalledWith(555, '✍️ Cuéntame un poco más.');
  });

  test('reenvía la pregunta de aclaración cuando la tarea es vaga', async () => {
    taskService.processTaskInput.mockResolvedValue({
      status: 'clarification',
      message: '❓ ACLARACIÓN: ¿Puedes dar más detalles?',
    });
    const bot = fakeBot();

    await handleTaskMessage(bot, buildTelegramMessage('algo'));

    expect(bot.sendMessage).toHaveBeenLastCalledWith(
      555,
      expect.stringContaining('ACLARACIÓN')
    );
  });

  test('responde con un mensaje amigable si Claude falla (timeout)', async () => {
    taskService.processTaskInput.mockRejectedValue(new Error('Claude timeout'));
    const bot = fakeBot();

    await handleTaskMessage(bot, buildTelegramMessage('Escribir un reporte largo'));

    const lastMessage = bot.sendMessage.mock.calls.slice(-1)[0][1];
    expect(lastMessage).toMatch(/momento|problema|conexión/i);
  });
});

describe('manejo de errores', () => {
  test('friendlyMessage clasifica timeouts y errores de API', () => {
    expect(friendlyMessage(new Error('request timeout'))).toMatch(/momento/i);
    expect(friendlyMessage({ status: 503, message: 'bad gateway' })).toMatch(/conexión/i);
    expect(friendlyMessage(new Error('algo raro'))).toMatch(/problema/i);
  });
});

describe('Supabase - retry logic', () => {
  beforeEach(() => jest.clearAllMocks());

  test('withRetry reintenta una operación que falla y luego tiene éxito', async () => {
    const realRetry = jest.requireActual('../src/services/supabaseService').withRetry;
    let attempts = 0;
    const operation = jest.fn(async () => {
      attempts += 1;
      if (attempts < 3) throw new Error('Supabase down');
      return 'ok';
    });

    const result = await realRetry(operation, { retries: 2, baseDelayMs: 1 });

    expect(result).toBe('ok');
    expect(operation).toHaveBeenCalledTimes(3);
  });

  test('withRetry lanza el error si se agotan los reintentos', async () => {
    const realRetry = jest.requireActual('../src/services/supabaseService').withRetry;
    const operation = jest.fn(async () => {
      throw new Error('Supabase down');
    });

    await expect(realRetry(operation, { retries: 1, baseDelayMs: 1 })).rejects.toThrow(
      'Supabase down'
    );
  });
});
