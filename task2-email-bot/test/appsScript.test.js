import test from 'node:test'
import assert from 'node:assert/strict'
import { createAppsScriptStorage } from '../src/storage/appsScript.js'

function fakeFetch(handler) {
  const calls = []
  const fetchImpl = async (url, options) => {
    calls.push({ url, options })
    return handler(url, options)
  }
  return { fetchImpl, calls }
}

function responseJson(payload) {
  return {
    ok: true,
    status: 200,
    async text() {
      return JSON.stringify(payload)
    },
  }
}

test('Apps Script: health-check и append передают секрет и строки', async () => {
  const { fetchImpl, calls } = fakeFetch((url, options) => {
    if (options.method === 'GET') return responseJson({ ok: true, service: 'novaskill-email-bot' })
    return responseJson({ ok: true, count: 1 })
  })

  const storage = createAppsScriptStorage({
    url: 'https://script.google.com/macros/s/test/exec',
    secret: 'secret-value',
    tab: 'Задача 2',
    fetchImpl,
  })

  await storage.init()
  await storage.appendRows([['2026-12-29 12:55:37', 'user@example.com']])

  assert.equal(calls.length, 2)
  const body = JSON.parse(calls[1].options.body)
  assert.equal(body.secret, 'secret-value')
  assert.equal(body.tab, 'Задача 2')
  assert.equal(body.rows[0][1], 'user@example.com')
  assert.ok(Array.isArray(body.headers))
})

test('Apps Script: неверный secret приводит к ошибке', async () => {
  const { fetchImpl } = fakeFetch(() => responseJson({ ok: false, error: 'Неверный секрет' }))
  const storage = createAppsScriptStorage({
    url: 'https://script.google.com/macros/s/test/exec',
    secret: 'wrong',
    tab: 'Задача 2',
    fetchImpl,
  })

  await assert.rejects(() => storage.appendRows([['x']]), /Неверный секрет/)
})
