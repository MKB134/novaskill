import test from 'node:test'
import assert from 'node:assert/strict'
import { createGoogleSheetsStorage } from '../src/storage/googleSheets.js'

function fakeSheets() {
  const calls = []
  const client = {
    spreadsheets: {
      get: async (options) => {
        calls.push(['get', options])
        return { data: { sheets: [] } }
      },
      batchUpdate: async (options) => {
        calls.push(['batchUpdate', options])
        return {}
      },
      values: {
        get: async (options) => {
          calls.push(['values.get', options])
          return { data: { values: [] } }
        },
        update: async (options) => {
          calls.push(['values.update', options])
          return {}
        },
        append: async (options) => {
          calls.push(['values.append', options])
          return {}
        },
      },
    },
  }
  return { client, calls }
}

test('Google Sheets: создаёт лист, пишет шапку и добавляет строки', async () => {
  const { client, calls } = fakeSheets()
  const storage = createGoogleSheetsStorage({
    spreadsheetId: 'spreadsheet-id',
    credentials: { client_email: 'sa@example.com', private_key: 'not-used' },
    tab: 'Задача 2',
    sheetsClient: client,
  })

  await storage.init()
  await storage.appendRows([['2026-12-29 12:55:37', 'user@example.com']])

  assert.equal(calls[0][0], 'get')
  assert.equal(calls[1][0], 'batchUpdate')
  assert.equal(calls[2][0], 'values.get')
  assert.equal(calls[3][0], 'values.update')
  assert.deepEqual(calls[3][1].requestBody.values[0].slice(0, 2), ['Дата (МСК)', 'Email'])
  assert.equal(calls[3][1].valueInputOption, 'RAW')

  const appendCall = calls.find(([name]) => name === 'values.append')
  assert.ok(appendCall)
  assert.equal(appendCall[1].range, "'Задача 2'!A:I")
  assert.equal(appendCall[1].valueInputOption, 'RAW')
  assert.equal(appendCall[1].requestBody.values[0][1], 'user@example.com')
})
