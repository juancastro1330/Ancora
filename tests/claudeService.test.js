const mockCreate = jest.fn();

jest.mock('@anthropic-ai/sdk', () =>
  jest.fn().mockImplementation(() => ({
    messages: { create: mockCreate },
  }))
);

const {
  breakdownTask,
  parseSteps,
  parseDuration,
  parseTaskTitle,
  parseTotalTime,
} = require('../src/services/claudeService');
const {
  validBreakdownText,
  clarificationText,
  buildAnthropicResponse,
} = require('./fixtures/mockResponses');

describe('claudeService - parsing', () => {
  test('parseSteps extrae todos los pasos del desglose', () => {
    const steps = parseSteps(validBreakdownText);
    expect(steps).toHaveLength(6);
    expect(steps.length).toBeGreaterThanOrEqual(5);
    expect(steps.length).toBeLessThanOrEqual(8);
  });

  test('cada paso incluye número, título, tiempo y descripción', () => {
    const steps = parseSteps(validBreakdownText);
    const first = steps[0];
    expect(first.number).toBe(1);
    expect(first.title).toBe('PREPARAR EL ESPACIO');
    expect(first.time).toBe('15min');
    expect(first.description).toContain('escritorio');
    expect(first.duration_minutes).toBe(15);
  });

  test('parseDuration interpreta horas y minutos', () => {
    expect(parseDuration('30min')).toBe(30);
    expect(parseDuration('1h')).toBe(60);
    expect(parseDuration('2h 30min')).toBe(150);
    expect(parseDuration('')).toBe(0);
  });

  test('parseTaskTitle y parseTotalTime extraen el encabezado', () => {
    expect(parseTaskTitle(validBreakdownText, 'fallback')).toBe('Escribir un reporte');
    expect(parseTotalTime(validBreakdownText)).toBe('5h');
  });
});

describe('claudeService - breakdownTask', () => {
  beforeEach(() => {
    mockCreate.mockReset();
  });

  test('devuelve entre 5 y 8 pasos para una tarea válida', async () => {
    mockCreate.mockResolvedValue(buildAnthropicResponse(validBreakdownText));

    const result = await breakdownTask('Escribir un reporte', 'es');

    expect(result.needs_clarification).toBe(false);
    expect(result.total_steps).toBeGreaterThanOrEqual(5);
    expect(result.total_steps).toBeLessThanOrEqual(8);
    expect(result.task_title).toBe('Escribir un reporte');
    expect(result.total_time).toBe('5h');
  });

  test('pasa el idioma del usuario en el mensaje', async () => {
    mockCreate.mockResolvedValue(buildAnthropicResponse(validBreakdownText));

    await breakdownTask('Write a report', 'en');

    const callArgs = mockCreate.mock.calls[0][0];
    expect(callArgs.messages[0].content).toContain('en');
  });

  test('detecta cuando la tarea es muy vaga y pide aclaración', async () => {
    mockCreate.mockResolvedValue(buildAnthropicResponse(clarificationText));

    const result = await breakdownTask('algo', 'es');

    expect(result.needs_clarification).toBe(true);
    expect(result.clarification).toContain('?');
    expect(result.steps).toHaveLength(0);
  });

  test('propaga el error si Claude falla (manejo de errores)', async () => {
    mockCreate.mockRejectedValue(new Error('network timeout'));

    await expect(breakdownTask('Escribir un reporte', 'es')).rejects.toThrow();
  });
});
