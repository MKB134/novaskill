import test from 'node:test'
import assert from 'node:assert/strict'
import { loadConfig, normalizeSpreadsheetId } from '../src/config.js'

test('достаёт ID таблицы из полной ссылки', () => {
  assert.equal(
    normalizeSpreadsheetId('https://docs.google.com/spreadsheets/d/1AbCdEf_123/edit#gid=0'),
    '1AbCdEf_123',
  )
  assert.equal(normalizeSpreadsheetId('1AbCdEf_123'), '1AbCdEf_123')
  assert.equal(normalizeSpreadsheetId(''), '')
})

test('собирает CSV-конфигурацию', () => {
  const config = loadConfig({
    TELEGRAM_BOT_TOKEN: '123:test',
    STORAGE_MODE: 'csv',
  })

  assert.equal(config.storage.mode, 'csv')
  assert.equal(config.storage.tab, 'Задача 2')
  assert.equal(config.telegram.token, '123:test')
})

test('падает с понятной ошибкой без токена', () => {
  assert.throws(() => loadConfig({}), /TELEGRAM_BOT_TOKEN/)
})

test('падает, если для google не указан ID таблицы', () => {
  assert.throws(
    () => loadConfig({ TELEGRAM_BOT_TOKEN: '123:test', STORAGE_MODE: 'google' }),
    /GOOGLE_SHEET_ID/,
  )
})
