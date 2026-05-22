# Ancora AI — Bot de Telegram (Sprint 1 MVP)

Bot de Telegram que ayuda a personas con **ADHD** a desglosar tareas complejas
en 5–8 pasos manejables, usando la **Claude API**. Los datos se persisten en
**Supabase** y el despliegue se realiza en **Railway**.

## Funcionalidades del Sprint 1

- `/start` — Bienvenida y registro del usuario.
- `/help` — Lista de comandos y ejemplos de uso.
- Texto libre — Cualquier mensaje se interpreta como una tarea y se desglosa
  con Claude en pasos específicos con tiempo estimado.
- Persistencia de usuarios, tareas y pasos en Supabase.
- Manejo de errores con mensajes amigables y logging.
- Endpoint `/health` para el health check de Railway.

> Los comandos `/reminder` y `/tasks` están como base para el Sprint 2.
> Stripe/`/upgrade` llega en el Sprint 3.

## Tech stack

- Node.js 18+, Express
- `node-telegram-bot-api`
- `@anthropic-ai/sdk` (Claude)
- `@supabase/supabase-js` (PostgreSQL)
- Jest (tests)

## Estructura

```
src/
  index.js              Entry point (Express + arranque)
  bot.js                Inicialización y handlers de Telegram
  config.js             Configuración central
  commands/             /start, /help, /reminder, /tasks
  services/             claudeService, supabaseService, taskService
  db/                   schema.sql + init.js
  middleware/            errorHandler.js
  utils/                logger.js
tests/                  Tests Jest + fixtures
```

## Setup local

1. Clona el repositorio.
2. Instala dependencias:
   ```bash
   npm install
   ```
3. Crea tu archivo `.env` a partir de la plantilla:
   ```bash
   cp .env.example .env
   ```
   y completa `TELEGRAM_TOKEN`, `CLAUDE_API_KEY`, `SUPABASE_URL` y `SUPABASE_KEY`.
4. Crea el esquema de base de datos: copia el contenido de
   `src/db/schema.sql` y ejecútalo en el **SQL editor** de Supabase.
5. Arranca en modo desarrollo:
   ```bash
   npm run dev
   ```

## Testing

```bash
npm test            # ejecuta la suite
npm run test:coverage
```

## Deploy

Ver [`DEPLOYMENT.md`](./DEPLOYMENT.md) para los pasos completos en Railway.

## Status

- [x] `/start` command
- [x] `/help` command
- [x] Text input (task breakdown)
- [x] Claude integration
- [x] Supabase storage
- [x] Error handling + logging
- [x] Tests (Jest)
- [ ] Reminders (Sprint 2)
- [ ] Stripe integration (Sprint 3)
