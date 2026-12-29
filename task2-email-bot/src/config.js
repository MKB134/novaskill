import fs from 'node:fs'
import path from 'node:path'

const STORAGE_MODES = new Set(['google', 'apps_script', 'csv'])
const DEFAULT_TAB = 'Задача 2'

function clean(value) {
  return String(value ?? '').trim()
}

function parseAllowedIds(value) {
  const ids = clean(value)
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map(Number)
  return new Set(ids.filter((id) => Number.isFinite(id)))
}

/**
 * В .env можно указать ID таблицы или полную ссылку на неё.
 */
export function normalizeSpreadsheetId(value) {
  const input = clean(value)
  if (!input) return ''
  const match = input.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/)
  return match ? match[1] : input
}

function readServiceAccount(env) {
  const source = clean(env.GOOGLE_SERVICE_ACCOUNT_JSON) || clean(env.GOOGLE_APPLICATION_CREDENTIALS)
  if (!source) {
    throw new Error(
      'Не задан GOOGLE_SERVICE_ACCOUNT_JSON (путь к JSON-ключу сервисного аккаунта или сам JSON) и нет GOOGLE_APPLICATION_CREDENTIALS.',
    )
  }

  try {
    const raw = source.startsWith('{')
      ? source
      : fs.readFileSync(path.resolve(process.cwd(), source), 'utf8')
    const credentials = JSON.parse(raw)

    if (!credentials.client_email || !credentials.private_key) {
      throw new Error('В JSON сервисного аккаунта нет client_email/private_key.')
    }

    return credentials
  } catch (error) {
    throw new Error(`Не удалось прочитать сервисный аккаунт: ${error.message}`)
  }
}

export function loadConfig(env = process.env) {
  const telegramToken = clean(env.TELEGRAM_BOT_TOKEN)
  if (!telegramToken) {
    throw new Error('Не задан TELEGRAM_BOT_TOKEN. Скопируйте .env.example в .env и заполните токен.')
  }

  const storageMode = clean(env.STORAGE_MODE || 'google').toLowerCase()
  if (!STORAGE_MODES.has(storageMode)) {
    throw new Error(
      `Неизвестный STORAGE_MODE="${storageMode}". Допустимо: google, apps_script, csv.`,
    )
  }

  const tab = clean(env.GOOGLE_SHEET_TAB) || DEFAULT_TAB
  let storage

  if (storageMode === 'google') {
    const spreadsheetId = normalizeSpreadsheetId(env.GOOGLE_SHEET_ID)
    if (!spreadsheetId) {
      throw new Error(
        'Не задан GOOGLE_SHEET_ID: укажите ID Google-таблицы или полную ссылку на неё.',
      )
    }

    storage = {
      mode: 'google',
      spreadsheetId,
      credentials: readServiceAccount(env),
      tab,
    }
  } else if (storageMode === 'apps_script') {
    const url = clean(env.APPS_SCRIPT_URL)
    const secret = clean(env.APPS_SCRIPT_SECRET)
    if (!url) throw new Error('Не задан APPS_SCRIPT_URL для STORAGE_MODE=apps_script.')
    if (!secret) throw new Error('Не задан APPS_SCRIPT_SECRET для STORAGE_MODE=apps_script.')

    storage = { mode: 'apps_script', url, secret, tab }
  } else {
    storage = {
      mode: 'csv',
      path: path.resolve(process.cwd(), clean(env.CSV_PATH) || 'data/emails.csv'),
      tab,
    }
  }

  return {
    telegram: {
      token: telegramToken,
      apiRoot: clean(env.TELEGRAM_API_ROOT).replace(/\/$/, '') || undefined,
      resolveIp: clean(env.TELEGRAM_RESOLVE_IP) || undefined,
    },
    storage,
    allowedIds: parseAllowedIds(env.ALLOWED_TELEGRAM_IDS),
  }
}
