require('dotenv').config();

const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  logLevel: process.env.LOG_LEVEL || 'info',

  telegram: {
    token: process.env.TELEGRAM_TOKEN,
  },

  claude: {
    apiKey: process.env.CLAUDE_API_KEY,
    model: process.env.CLAUDE_MODEL || 'claude-sonnet-4-6',
    maxTokens: 1500,
  },

  supabase: {
    url: process.env.SUPABASE_URL,
    key: process.env.SUPABASE_KEY,
  },
};

/**
 * Valida que las variables de entorno críticas estén presentes.
 * No se ejecuta automáticamente para no romper los tests; se llama
 * de forma explícita desde el arranque de la aplicación.
 */
function validateConfig() {
  const required = [
    ['TELEGRAM_TOKEN', config.telegram.token],
    ['CLAUDE_API_KEY', config.claude.apiKey],
    ['SUPABASE_URL', config.supabase.url],
    ['SUPABASE_KEY', config.supabase.key],
  ];

  const missing = required.filter(([, value]) => !value).map(([name]) => name);

  if (missing.length > 0) {
    throw new Error(
      `Faltan variables de entorno requeridas: ${missing.join(', ')}. ` +
        'Copia .env.example a .env y completa los valores.'
    );
  }
}

module.exports = { config, validateConfig };
