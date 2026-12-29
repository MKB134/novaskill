import 'dotenv/config'
import { loadConfig } from './config.js'
import { createStorage } from './storage/index.js'
import { redactSecrets } from './redact.js'

async function main() {
  const config = loadConfig()
  const storage = createStorage(config.storage)
  await storage.init()
  console.log(
    JSON.stringify(
      {
        ok: true,
        storage: storage.mode,
        target: storage.targetLabel,
      },
      null,
      2,
    ),
  )
}

main().catch((error) => {
  console.error(
    'Не удалось проверить хранилище:',
    redactSecrets(error?.message || String(error), [
      process.env.TELEGRAM_BOT_TOKEN,
      process.env.APPS_SCRIPT_SECRET,
    ]),
  )
  process.exitCode = 1
})
