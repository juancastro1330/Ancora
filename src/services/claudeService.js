const Anthropic = require('@anthropic-ai/sdk');
const { config } = require('../config');
const logger = require('../utils/logger');

const SYSTEM_PROMPT = `Eres Ancora, un asistente especializado en ayudar a personas con ADHD a manejar tareas.

Tu rol: Desglosar tareas complejas en pasos MÁS PEQUEÑOS, específicos y alcanzables.

Reglas:
1. SIEMPRE crea entre 5 y 8 pasos (no menos de 5, no más de 8).
2. Cada paso debe tomar entre 15 minutos y 2 horas como máximo.
3. Sé EXTREMADAMENTE específico (no digas "empieza", di "siéntate en el escritorio, abre la laptop").
4. Incluye un tiempo estimado en cada paso.
5. Usa lenguaje positivo y motivador.
6. Si la tarea es simple, agrega contexto y motivación.
7. Si la tarea es demasiado vaga o corta para desglosarla, NO inventes pasos: responde
   únicamente con una línea que empiece con "❓ ACLARACIÓN:" seguida de una pregunta
   breve y amable para que el usuario dé más detalles.
8. Responde SIEMPRE en el mismo idioma en el que el usuario escribió su tarea.

Formato de respuesta EXACTO cuando puedas desglosar la tarea:

📋 DESGLOSE DE TU TAREA: [Título de la tarea]

Paso 1: [TÍTULO EN MAYÚSCULAS]
⏱️ Tiempo: [estimado]
📝 [descripción específica de qué hacer]

Paso 2: [TÍTULO EN MAYÚSCULAS]
⏱️ Tiempo: [estimado]
📝 [descripción específica de qué hacer]

[... continúa hasta el último paso, entre 5 y 8 en total]

⏰ TIEMPO TOTAL: [suma de todos los pasos]`;

let cachedClient = null;

function getClient() {
  if (!cachedClient) {
    cachedClient = new Anthropic({ apiKey: config.claude.apiKey });
  }
  return cachedClient;
}

/**
 * Convierte "2h 30min" -> 150, "1h" -> 60, "30min" -> 30.
 */
function parseDuration(timeString) {
  if (!timeString) return 0;
  const hoursMatch = timeString.match(/(\d+)\s*h/i);
  const minutesMatch = timeString.match(/(\d+)\s*min/i);
  const hours = hoursMatch ? parseInt(hoursMatch[1], 10) : 0;
  const minutes = minutesMatch ? parseInt(minutesMatch[1], 10) : 0;
  let total = hours * 60 + minutes;
  // Si no hubo unidades reconocidas pero hay un número suelto, asúmelo en minutos.
  if (total === 0) {
    const loose = timeString.match(/(\d+)/);
    if (loose) total = parseInt(loose[1], 10);
  }
  return total;
}

/**
 * Extrae los pasos del texto devuelto por Claude.
 */
function parseSteps(text) {
  if (!text) return [];

  const steps = [];
  // Divide el texto por marcadores "Paso N:".
  const blocks = text.split(/Paso\s+\d+\s*:/i);
  const numbers = [...text.matchAll(/Paso\s+(\d+)\s*:/gi)].map((m) => parseInt(m[1], 10));

  // blocks[0] es el texto previo al primer paso (el encabezado).
  for (let i = 1; i < blocks.length; i += 1) {
    const block = blocks[i];
    const titleMatch = block.match(/^\s*(.+)/);
    const timeMatch = block.match(/⏱️?\s*Tiempo\s*:\s*(.+)/i);
    const descMatch = block.match(/📝\s*([\s\S]+?)(?=\n\s*⏰|\n\s*Paso\s+\d+|$)/i);

    const title = titleMatch ? titleMatch[1].trim() : '';
    const time = timeMatch ? timeMatch[1].trim() : '';
    let description = descMatch ? descMatch[1].trim() : '';
    // Limpia un posible bloque de TIEMPO TOTAL que quede al final.
    description = description.replace(/⏰\s*TIEMPO TOTAL[\s\S]*$/i, '').trim();

    steps.push({
      number: numbers[i - 1] || i,
      title,
      time,
      duration_minutes: parseDuration(time),
      description,
    });
  }

  return steps;
}

/**
 * Extrae el título de la tarea desde el encabezado del desglose.
 */
function parseTaskTitle(text, fallback) {
  const match = text.match(/DESGLOSE DE TU TAREA\s*:\s*(.+)/i);
  return match ? match[1].trim() : fallback;
}

/**
 * Extrae el tiempo total declarado por Claude.
 */
function parseTotalTime(text) {
  const match = text.match(/TIEMPO TOTAL\s*:\s*(.+)/i);
  return match ? match[1].trim() : null;
}

/**
 * Llama a Claude para desglosar una tarea.
 *
 * @param {string} taskDescription - Texto de la tarea escrito por el usuario.
 * @param {string} language - Código de idioma del usuario (ej. 'es', 'en').
 * @returns {Promise<object>} Desglose estructurado.
 */
async function breakdownTask(taskDescription, language = 'es') {
  try {
    const response = await getClient().messages.create({
      model: config.claude.model,
      max_tokens: config.claude.maxTokens,
      system: [
        {
          type: 'text',
          text: SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [
        {
          role: 'user',
          content:
            `Idioma del usuario: ${language}.\n` +
            `Desglosa esta tarea: ${taskDescription}`,
        },
      ],
    });

    const text = (response.content || [])
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('\n')
      .trim();

    // Caso: la tarea es demasiado vaga y Claude pide aclaración.
    const clarificationMatch = text.match(/❓\s*ACLARACIÓN\s*:\s*([\s\S]+)/i);
    if (clarificationMatch) {
      return {
        needs_clarification: true,
        clarification: clarificationMatch[1].trim(),
        formatted_response: text,
        steps: [],
        total_steps: 0,
      };
    }

    const steps = parseSteps(text);

    return {
      needs_clarification: false,
      task_title: parseTaskTitle(text, taskDescription),
      total_time: parseTotalTime(text),
      steps,
      total_steps: steps.length,
      formatted_response: text,
    };
  } catch (error) {
    logger.error('[claudeService] Error llamando a Claude:', error.message);
    throw error;
  }
}

module.exports = {
  breakdownTask,
  parseSteps,
  parseDuration,
  parseTaskTitle,
  parseTotalTime,
  SYSTEM_PROMPT,
};
