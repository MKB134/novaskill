import 'dotenv/config'
import { loadConfig } from './config.js'
import { createStorage } from './storage/index.js'
import { BOT_COMMANDS, createBot } from './bot.js'
import { redactSecrets } from './redact.js'

async function main() {
  const config = loadConfig()
  const storage = createStorage(config.storage)

  await storage.init()

  const bot = createBot({
    token: config.telegram.token,
    apiRoot: config.telegram.apiRoot,
    resolveIp: config.telegram.resolveIp,
    storage,
    allowedIds: config.allowedIds,
    targetLabel: storage.targetLabel,
  })

  await bot.init()

  const username = bot.botInfo.username
  if (!/^iloyou[a-z0-9_]+bot$/i.test(username)) {
    console.warn(
      `[bot] ⚠️ Username @${username} не соответствует требованию @iloyou###. Переименуйте бота через @BotFather: Edit Username. Telegram требует окончание «bot».`,
    )
  }

  try {
    await bot.api.setMyCommands(BOT_COMMANDS)
  } catch (error) {
    console.warn('[bot] Не удалось установить команды:', error.message)
  }

  console.log(`[bot] Запущен @${username}; хранилище: ${storage.label}; цель: ${storage.targetLabel}`)

  const stop = async (signal) => {
    console.log(`\n[bot] ${signal}: останавливаюсь…`)
    try {
      await bot.stop()
    } catch (error) {
      console.error('[bot] Ошибка остановки:', error.message)
    }
  }

  process.once('SIGINT', () => stop('SIGINT'))
  process.once('SIGTERM', () => stop('SIGTERM'))

  await bot.start()
}

main().catch((error) => {
  console.error(
    '[bot] Не запустился:',
    redactSecrets(error?.message || String(error), [process.env.TELEGRAM_BOT_TOKEN]),
  )
  process.exitCode = 1
})
