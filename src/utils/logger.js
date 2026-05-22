const fs = require('fs');
const path = require('path');
const { config } = require('../config');

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };

const logsDir = path.join(__dirname, '..', '..', 'logs');
let logStream = null;

try {
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }
  logStream = fs.createWriteStream(path.join(logsDir, 'app.log'), { flags: 'a' });
} catch (err) {
  // Si el filesystem es de solo lectura (algunos entornos cloud) seguimos
  // logueando únicamente a consola.
  console.warn('No se pudo abrir el archivo de log, usando solo consola:', err.message);
}

function currentThreshold() {
  return LEVELS[config.logLevel] ?? LEVELS.info;
}

function write(level, args) {
  if (LEVELS[level] > currentThreshold()) return;

  const timestamp = new Date().toISOString();
  const message = args
    .map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a)))
    .join(' ');
  const line = `[${timestamp}] [${level.toUpperCase()}] ${message}`;

  const consoleFn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  consoleFn(line);

  if (logStream) {
    logStream.write(`${line}\n`);
  }
}

const logger = {
  error: (...args) => write('error', args),
  warn: (...args) => write('warn', args),
  info: (...args) => write('info', args),
  debug: (...args) => write('debug', args),
};

module.exports = logger;
