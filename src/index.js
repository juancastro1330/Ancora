const express = require('express');
const { config, validateConfig } = require('./config');
const logger = require('./utils/logger');
const { expressErrorHandler } = require('./middleware/errorHandler');
const { initializeBot } = require('./bot');
const { initializeDB } = require('./db/init');

const app = express();
app.use(express.json());

// Health check para Railway.
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/', (req, res) => {
  res.json({ name: 'Ancora AI Bot', sprint: 1 });
});

app.use(expressErrorHandler);

async function start() {
  try {
    validateConfig();

    await initializeDB();
    logger.info('✅ Base de datos verificada');

    await initializeBot();
    logger.info('✅ Bot iniciado');

    app.listen(config.port, () => {
      logger.info(`✅ Servidor escuchando en el puerto ${config.port}`);
    });
  } catch (error) {
    logger.error('❌ Error de arranque:', error.message);
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason) => {
  logger.error('❌ Unhandled rejection:', reason);
});

start();

module.exports = { app };
