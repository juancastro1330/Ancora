/**
 * Respuestas simuladas usadas en los tests.
 */

// Respuesta típica de Claude con un desglose válido (6 pasos).
const validBreakdownText = `📋 DESGLOSE DE TU TAREA: Escribir un reporte

Paso 1: PREPARAR EL ESPACIO
⏱️ Tiempo: 15min
📝 Siéntate en tu escritorio, abre la laptop y cierra apps que distraigan.

Paso 2: DEFINIR EL TEMA
⏱️ Tiempo: 30min
📝 Escribe en una hoja el objetivo del reporte y a quién va dirigido.

Paso 3: INVESTIGAR FUENTES
⏱️ Tiempo: 1h
📝 Busca 3 fuentes confiables y guárdalas en un documento.

Paso 4: CREAR EL ESQUELETO
⏱️ Tiempo: 30min
📝 Escribe los títulos de cada sección del reporte.

Paso 5: ESCRIBIR EL BORRADOR
⏱️ Tiempo: 2h
📝 Rellena cada sección sin preocuparte por la perfección.

Paso 6: REVISAR Y PULIR
⏱️ Tiempo: 45min
📝 Lee en voz alta, corrige errores y ajusta el formato final.

⏰ TIEMPO TOTAL: 5h`;

// Respuesta cuando la tarea es demasiado vaga.
const clarificationText = `❓ ACLARACIÓN: ¿Podrías contarme un poco más sobre qué quieres lograr? Por ejemplo, ¿qué tipo de tarea es y para cuándo la necesitas?`;

// Estructura que devuelve el SDK de Anthropic.
function buildAnthropicResponse(text) {
  return {
    id: 'msg_test',
    role: 'assistant',
    content: [{ type: 'text', text }],
    model: 'claude-sonnet-4-6',
    stop_reason: 'end_turn',
  };
}

// Mensaje simulado de Telegram.
function buildTelegramMessage(text, overrides = {}) {
  return {
    message_id: 1,
    text,
    chat: { id: 555, type: 'private' },
    from: {
      id: 999,
      first_name: 'Test',
      username: 'testuser',
      language_code: 'es',
      ...(overrides.from || {}),
    },
    ...overrides,
  };
}

module.exports = {
  validBreakdownText,
  clarificationText,
  buildAnthropicResponse,
  buildTelegramMessage,
};
