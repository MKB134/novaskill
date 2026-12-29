import { google } from 'googleapis'
import { SHEET_HEADERS } from '../rows.js'

function columnLetter(count) {
  let value = count
  let result = ''
  while (value > 0) {
    const remainder = (value - 1) % 26
    result = String.fromCharCode(65 + remainder) + result
    value = Math.floor((value - 1) / 26)
  }
  return result
}

function quoteSheetName(name) {
  return `'${String(name).replace(/'/g, "''")}'`
}

function createSheetsClient(credentials) {
  if (!credentials) {
    throw new Error('Для Google Sheets нужен сервисный аккаунт: credentials не заданы.')
  }

  const auth = new google.auth.JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  })

  return google.sheets({ version: 'v4', auth })
}

function friendlyGoogleError(error, credentials) {
  const status =
    error?.response?.status ??
    error?.status ??
    (typeof error?.code === 'number' ? error.code : undefined)
  const message = error?.response?.data?.error?.message || error?.message || String(error)

  if (status === 403 || /permission|forbidden/i.test(message)) {
    return new Error(
      `Нет доступа к таблице. Откройте Google Sheet, нажмите «Настройки доступа» и добавьте ${credentials?.client_email ?? 'сервисный аккаунт'} с правом «Редактор». Исходная ошибка Google: ${message}`,
    )
  }

  if (status === 404) {
    return new Error(
      'Google Sheet не найдена. Проверьте GOOGLE_SHEET_ID (ID или ссылку на таблицу).',
    )
  }

  return new Error(`Google Sheets: ${message}`)
}

export function createGoogleSheetsStorage({
  spreadsheetId,
  credentials,
  tab,
  headers = SHEET_HEADERS,
  sheetsClient,
}) {
  const sheets = sheetsClient ?? createSheetsClient(credentials)
  const quotedTab = quoteSheetName(tab)
  const lastColumn = columnLetter(headers.length)
  let ready

  async function ensure() {
    if (ready) return ready

    ready = (async () => {
      let meta
      try {
        meta = await sheets.spreadsheets.get({
          spreadsheetId,
          fields: 'sheets.properties(title)',
        })
      } catch (error) {
        throw friendlyGoogleError(error, credentials)
      }

      const tabExists = Boolean(
        meta.data.sheets?.some((sheet) => sheet.properties?.title === tab),
      )

      if (!tabExists) {
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId,
          requestBody: {
            requests: [{ addSheet: { properties: { title: tab } } }],
          },
        })
      }

      const headerRange = `${quotedTab}!A1:${lastColumn}1`
      const headerResult = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: headerRange,
      })
      const firstRow = headerResult.data.values?.[0] ?? []
      const hasHeader = firstRow.some((cell) => String(cell).trim() !== '')

      if (!hasHeader) {
        await sheets.spreadsheets.values.update({
          spreadsheetId,
          range: `${quotedTab}!A1`,
          valueInputOption: 'RAW',
          requestBody: { values: [headers] },
        })
      }
    })()

    try {
      await ready
    } catch (error) {
      ready = undefined
      throw error
    }
  }

  return {
    mode: 'google',
    label: 'Google Sheets API',
    targetLabel: `Google Sheet, лист «${tab}»`,
    headers,
    async init() {
      await ensure()
    },
    async appendRows(rows) {
      await ensure()
      if (!rows.length) return

      try {
        await sheets.spreadsheets.values.append({
          spreadsheetId,
          range: `${quotedTab}!A:${lastColumn}`,
          valueInputOption: 'RAW',
          insertDataOption: 'INSERT_ROWS',
          requestBody: { values: rows },
        })
      } catch (error) {
        throw friendlyGoogleError(error, credentials)
      }
    },
  }
}
