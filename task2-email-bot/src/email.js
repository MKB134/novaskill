/**
 * Ищем email-адреса в произвольном тексте: обычное сообщение, пересланное
 * письмо, подпись к файлу. Поддерживаем кириллицу в local-part/домене.
 */
const EMAIL_PATTERN =
  /[\p{L}\p{N}._%+-]+@(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+(?:[\p{L}]{2,}|xn--[a-z0-9-]{2,})(?![-\p{L}\p{N}])/giu

export function extractEmails(text) {
  if (typeof text !== 'string' || !text.trim()) return []

  const seen = new Set()
  const emails = []

  for (const match of text.matchAll(EMAIL_PATTERN)) {
    const email = match[0].replace(/[.,;:!?]+$/, '')
    const key = email.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    emails.push(email)
  }

  return emails
}
