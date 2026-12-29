import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTelegramRows, formatMoscowDateTime } from '../src/rows.js'

test('форматирует дату в сортируемую строку МСК', () => {
  assert.equal(formatMoscowDateTime(new Date('2026-12-29T09:55:37Z')), '2026-12-29 12:55:37')
  assert.equal(formatMoscowDateTime(new Date('2026-06-30T22:05:09Z')), '2026-07-01 01:05:09')
})

test('собирает строки Telegram для каждого email', () => {
  const message = {
    text: 'Почта: a@example.com и b@example.org',
    date: 1798523737,
    message_id: 42,
    chat: { id: 1001 },
    from: { id: 2002, first_name: 'Иван', last_name: 'Петров', username: 'ivan' },
  }
  const rows = buildTelegramRows({
    emails: ['a@example.com', 'b@example.org'],
    message,
    updateId: 900,
  })

  assert.equal(rows.length, 2)
  assert.equal(rows[0][1], 'a@example.com')
  assert.equal(rows[0][2], 'Иван Петров')
  assert.equal(rows[0][3], '@ivan')
  assert.equal(rows[0][4], 2002)
  assert.equal(rows[0][5], 1001)
  assert.equal(rows[0][6], 42)
  assert.equal(rows[0][7], 900)
  assert.equal(rows[0][8], message.text)
  assert.match(rows[0][0], /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
})
