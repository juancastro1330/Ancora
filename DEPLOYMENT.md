# Despliegue — Ancora AI Bot

Guía para desplegar el bot en **Railway** con base de datos en **Supabase**.

## 1. Prerequisitos

- Cuenta en [Telegram BotFather](https://t.me/BotFather) → token del bot.
- API key de Claude en [console.anthropic.com](https://console.anthropic.com).
- Proyecto en [Supabase](https://supabase.com).
- Cuenta en [Railway](https://railway.app).

## 2. Configurar Supabase

1. Crea un proyecto nuevo en Supabase.
2. Abre **SQL Editor** y ejecuta el contenido de `src/db/schema.sql`.
   Esto crea las tablas `users`, `reminders`, `tasks`, `task_steps` y los índices.
3. En **Project Settings → API** copia:
   - `Project URL` → `SUPABASE_URL`
   - `anon public key` → `SUPABASE_KEY`

## 3. Crear el bot de Telegram

1. Habla con [@BotFather](https://t.me/BotFather), usa `/newbot`.
2. Copia el token → `TELEGRAM_TOKEN`.

## 4. Desplegar en Railway

1. Conecta el repositorio de GitHub en Railway (**New Project → Deploy from GitHub**).
2. Railway detecta `railway.json`:
   - Build: `npm install`
   - Start: `node src/index.js`
   - Health check: `/health`
3. En **Variables**, agrega las variables de entorno (ver `.env.example`):

   | Variable | Descripción |
   |---|---|
   | `TELEGRAM_TOKEN` | Token del bot de Telegram |
   | `CLAUDE_API_KEY` | API key de Anthropic |
   | `CLAUDE_MODEL` | (opcional) modelo, por defecto `claude-sonnet-4-6` |
   | `SUPABASE_URL` | URL del proyecto Supabase |
   | `SUPABASE_KEY` | Anon key de Supabase |
   | `NODE_ENV` | `production` |
   | `PORT` | Railway lo asigna automáticamente |
   | `LOG_LEVEL` | `info` recomendado en producción |

4. Cada `push` a `main` dispara un deploy automático.

## 5. Deploy automático vía GitHub Actions (opcional)

El workflow `.github/workflows/deploy.yml` ejecuta los tests y luego despliega.
Requiere el secret `RAILWAY_TOKEN` en **GitHub → Settings → Secrets → Actions**
(obtén el token con `railway login` y `railway whoami`, o desde el dashboard).

## 6. Verificación

- `GET https://<tu-app>.railway.app/health` → `{ "status": "ok" }`
- En Telegram, envía `/start` al bot y luego una tarea de prueba como
  *"Tengo que escribir un reporte"*.

## Troubleshooting

- **El bot no responde**: revisa que `TELEGRAM_TOKEN` sea correcto y que no
  haya otra instancia con polling activo (Telegram solo permite una).
- **Error de Supabase al guardar**: confirma que ejecutaste `schema.sql`.
- **`409 Conflict` en polling**: hay dos procesos del bot corriendo a la vez.
