import { SHEET_HEADERS } from '../rows.js'

async function readJson(response) {
  const text = await response.text()
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error(
      `Apps Script вернул не JSON (HTTP ${response.status}). Проверьте, что Web App развёрнут с доступом «Anyone» и указан URL /exec. Фрагмент ответа: ${text.slice(0, 180)}`,
    )
  }
  return data
}

export function createAppsScriptStorage({
  url,
  secret,
  tab,
  headers = SHEET_HEADERS,
  fetchImpl = fetch,
}) {
  async function request(method, payload) {
    const response = await fetchImpl(url, {
      method,
      headers: payload ? { 'Content-Type': 'application/json' } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
      signal: AbortSignal.timeout(20_000),
      redirect: 'follow',
    })

    if (!response.ok) {
      throw new Error(`Apps Script HTTP ${response.status}`)
    }

    const data = await readJson(response)
    if (!data.ok) {
      throw new Error(data.error || 'Apps Script вернул ошибку')
    }
    return data
  }

  return {
    mode: 'apps_script',
    label: 'Google Apps Script Web App',
    targetLabel: `Google Sheet, лист «${tab}»`,
    headers,
    async init() {
      const data = await request('GET')
      if (data.service !== 'novaskill-email-bot') {
        throw new Error(
          'URL отвечает, но это не Web App нашего скрипта. Проверьте APPS_SCRIPT_URL.',
        )
      }
    },
    async appendRows(rows) {
      if (!rows.length) return
      await request('POST', {
        secret,
        tab,
        headers,
        rows,
      })
    },
  }
}
