import test from 'node:test'
import assert from 'node:assert/strict'
import { handleIncomingMessage } from '../src/handler.js'

function makeMessage(overrides = {}) {
  return {
    text: 'Мой email: user@example.com',
    caption: undefined,
    date: 1798523737,
    message_id: 7,
    chat: { id: 10 },
    from: { id: 20, first_name: 'Иван', username: 'ivan' },
    ...overrides,
  }
}

function makeStorage() {
  const calls = []
  return {
    calls,
    async appendRows(rows) {
      calls.push(rows)
    },
  }
}

test('записывает email и отвечает подтверждением', async () => {
  const storage = makeStorage()
  const result = await handleIncomingMessage({
    message: makeMessage(),
    storage,
    updateId: 1,
  })

  assert.equal(storage.calls.length, 1)
  assert.equal(storage.calls[0].length, 1)
  assert.equal(storage.calls[0][0][1], 'user@example.com')
  assert.match(result.reply, /Записал/)
  assert.match(result.reply, /user@example\.com/)
})

test('просит прислать email, если адреса нет', async () => {
  const storage = makeStorage()
  const result = await handleIncomingMessage({
    message: makeMessage({ text: 'просто текст' }),
    storage,
  })

  assert.equal(storage.calls.length, 0)
  assert.match(result.reply, /Не нашёл email/)
})

test('записывает несколько адресов из одного сообщения', async () => {
  const storage = makeStorage()
  const result = await handleIncomingMessage({
    message: makeMessage({ text: 'a@example.com, b@example.org' }),
    storage,
  })

  assert.equal(storage.calls[0].length, 2)
  assert.match(result.reply, /2 адреса/)
})

test('поддерживает caption вместо text', async () => {
  const storage = makeStorage()
  const result = await handleIncomingMessage({
    message: makeMessage({ text: undefined, caption: 'Контакт: caption@example.com' }),
    storage,
  })

  assert.equal(storage.calls[0][0][1], 'caption@example.com')
  assert.match(result.reply, /caption@example\.com/)
})

test('ограничивает доступ, если задан allowlist', async () => {
  const storage = makeStorage()
  const result = await handleIncomingMessage({
    message: makeMessage(),
    storage,
    allowedIds: new Set([999]),
  })

  assert.equal(result.skipped, true)
  assert.equal(storage.calls.length, 0)
})
