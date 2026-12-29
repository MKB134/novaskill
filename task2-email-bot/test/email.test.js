import test from 'node:test'
import assert from 'node:assert/strict'
import { extractEmails } from '../src/email.js'

test('извлекает email из текста и убирает финальную точку', () => {
  assert.deepEqual(extractEmails('Мой email: ivan.petrov+test@example.com.'), [
    'ivan.petrov+test@example.com',
  ])
})

test('понимает формат Name <email> и mailto:', () => {
  assert.deepEqual(extractEmails('Name <user@example.org>'), ['user@example.org'])
  assert.deepEqual(extractEmails('mailto:user@example.com'), ['user@example.com'])
})

test('убирает дубли без учёта регистра и сохраняет порядок', () => {
  assert.deepEqual(extractEmails('a@b.co, C@D.IO; a@b.co'), ['a@b.co', 'C@D.IO'])
})

test('поддерживает кириллицу в адресе', () => {
  assert.deepEqual(extractEmails('почта@пример.рф'), ['почта@пример.рф'])
})

test('не считает email то, что не является email', () => {
  assert.deepEqual(extractEmails('no email here'), [])
  assert.deepEqual(extractEmails('test@localhost'), [])
  assert.deepEqual(extractEmails('foo@bar.com-extra'), [])
  assert.deepEqual(extractEmails('a@b..com'), [])
})

test('выделяет несколько адресов из пересланного письма', () => {
  const text = 'Кому: sales@example.com\nКопия: manager@example.org\nТема: заявка'
  assert.deepEqual(extractEmails(text), ['sales@example.com', 'manager@example.org'])
})
