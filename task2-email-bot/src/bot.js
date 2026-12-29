import https from 'node:https'
import { isIP } from 'node:net'
import { Bot } from 'grammy'
import { handleIncomingMessage } from './handler.js'
import { redactSecrets } from './redact.js'

export const BOT_COMMANDS = [
  { command: 'start', description: 'Как сохранить email в таблицу' },
  { command: 'help', description: 'Помощь' },
]

function buildClientOptions({ apiRoot, resolveIp }) {
  const options = {}

  if (apiRoot) options.apiRoot = apiRoot

  if (resolveIp) {
    const ipVersion = isIP(resolveIp)
    if (!ipVersion) {
      throw new Error(`TELEGRAM_RESOLVE_IP="${resolveIp}" не является IP-адресом.`)
    }

    const agent = new https.Agent({
      keepAlive: true,
      lookup(hostname, lookupOptions, callback) {
        if (typeof lookupOptions === 'function') {
          callback = lookupOptions
          lookupOptions = {}
        }

        if (lookupOptions?.all) {
          callback(null, [{ address: resolveIp, family: ipVersion }])
        } else {
          callback(null, resolveIp, ipVersion)
        }
      },
    })

    options.baseFetchConfig = { agent }
  }

  return Object.keys(options).length ? options : undefined
}

export function createBot({
  token,
  apiRoot,
  resolveIp,
  storage,
  allowedIds = new Set(),
  targetLabel = 'Google Sheet, лист «Задача 2»',
}) {
  const clientOptions = buildClientOptions({ apiRoot, resolveIp })
  const bot = new Bot(token, clientOptions ? { client: clientOptions } : undefined)

  const startText =
    `Привет! Я сохраняю email-адреса в таблицу: ${targetLabel}.\n\n` +
    'Пришлите адрес текстом — например, name@example.com. Можно несколько адресов в одном сообщении: я добавлю каждый отдельной строкой.\n\n' +
    'Команда /help — краткая памятка.'

  bot.command('start', (ctx) => ctx.reply(startText))
  bot.command('help', (ctx) => ctx.reply(startText))

  async function onMessage(ctx) {
    const message = ctx.message
    if (!message) return

    const text = message.text ?? message.caption ?? ''
    if (text.startsWith('/')) return

    const result = await handleIncomingMessage({
      message,
      storage,
      allowedIds,
      updateId: ctx.update.update_id,
      targetLabel,
    })

    if (result.reply) {
      await ctx.reply(result.reply)
    }
  }

  bot.on('message:text', onMessage)
  bot.on('message:caption', onMessage)

  bot.catch((error) => {
    const message =
      error?.error?.message || error?.message || String(error)
    console.error('[bot] Ошибка обработки update:', redactSecrets(message, [token]))
  })

  return bot
}
