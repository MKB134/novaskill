import { extractEmails } from './email.js'
import { buildTelegramRows } from './rows.js'

function pluralizeAddresses(count) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return 'адрес'
  if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) return 'адреса'
  return 'адресов'
}

/**
 * Чистая логика обработки сообщения: её удобно тестировать без Telegram
 * и без реального Google Sheet.
 */
export async function handleIncomingMessage({
  message,
  storage,
  allowedIds = new Set(),
  updateId,
  targetLabel = 'Google Sheet, лист «Задача 2»',
}) {
  const sender = message.from

  if (allowedIds.size > 0 && (!sender || !allowedIds.has(sender.id))) {
    return { skipped: true, emails: [], reply: null }
  }

  const text = message.text ?? message.caption ?? ''
  const emails = extractEmails(text)

  if (emails.length === 0) {
    return {
      emails,
      reply: `Не нашёл email. Пришлите адрес в формате name@example.com — я запишу его в ${targetLabel}.`,
    }
  }

  const rows = buildTelegramRows({ emails, message, updateId })

  try {
    await storage.appendRows(rows)
  } catch (error) {
    console.error('[storage] Не удалось записать строки:', error)
    return {
      emails,
      reply: '⚠️ Не смог записать в таблицу. Попробуйте отправить адрес ещё раз чуть позже.',
    }
  }

  if (emails.length === 1) {
    return {
      emails,
      reply: `✅ Записал в ${targetLabel}: ${emails[0]}`,
    }
  }

  return {
    emails,
    reply: `✅ Записал в ${targetLabel} — ${emails.length} ${pluralizeAddresses(emails.length)}:\n${emails.join('\n')}`,
  }
}
