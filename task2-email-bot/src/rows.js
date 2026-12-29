export const SHEET_HEADERS = [
  'Дата (МСК)',
  'Email',
  'Имя',
  'Telegram username',
  'Telegram ID',
  'Chat ID',
  'Message ID',
  'Update ID',
  'Исходное сообщение',
]

/** ISO-подобная строка, сортируемая как дата: YYYY-MM-DD HH:mm:ss (МСК). */
export function formatMoscowDateTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)

  const values = Object.fromEntries(
    parts.filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]),
  )

  return `${values.year}-${values.month}-${values.day} ${values.hour}:${values.minute}:${values.second}`
}

export function buildTelegramRows({ emails, message, updateId }) {
  const sender = message.from ?? message.sender_chat ?? {}
  const name =
    [sender.first_name, sender.last_name].filter(Boolean).join(' ') || sender.title || ''
  const username = sender.username ? `@${sender.username}` : ''
  const rawText = message.text ?? message.caption ?? ''
  const date = message.date ? new Date(message.date * 1000) : new Date()
  const dateText = formatMoscowDateTime(date)
  const chatId = message.chat?.id ?? ''
  const senderId = sender.id ?? ''
  const messageId = message.message_id ?? ''

  return emails.map((email) => [
    dateText,
    email,
    name,
    username,
    senderId,
    chatId,
    messageId,
    updateId ?? '',
    rawText,
  ])
}
