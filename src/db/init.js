const { getClient } = require('../services/supabaseService');
const logger = require('../utils/logger');

/**
 * Verifica la conexión con Supabase al arrancar.
 *
 * Nota: el esquema (src/db/schema.sql) debe ejecutarse manualmente una
 * sola vez en el SQL editor de Supabase. La clave anónima no tiene
 * permisos de DDL, así que aquí solo comprobamos conectividad.
 */
async function initializeDB() {
  try {
    const { error } = await getClient().from('users').select('id').limit(1);

    if (error) {
      logger.warn(
        '[initDB] No se pudo verificar la tabla "users". ' +
          '¿Ejecutaste src/db/schema.sql en Supabase? Detalle:',
        error.message
      );
      return false;
    }

    logger.info('[initDB] Conexión con Supabase verificada');
    return true;
  } catch (error) {
    logger.warn('[initDB] No se pudo conectar con Supabase:', error.message);
    return false;
  }
}

module.exports = { initializeDB };
