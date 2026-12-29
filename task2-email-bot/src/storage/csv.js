import fs from 'node:fs/promises'
import path from 'node:path'
import { SHEET_HEADERS } from '../rows.js'

function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function toCsvLine(values) {
  return `${values.map(csvCell).join(',')}\n`
}

export function createCsvStorage({ filePath, headers = SHEET_HEADERS }) {
  let ready

  async function ensure() {
    if (ready) return ready

    ready = (async () => {
      await fs.mkdir(path.dirname(filePath), { recursive: true })
      let exists = true
      try {
        await fs.access(filePath)
      } catch {
        exists = false
      }

      if (!exists) {
        await fs.writeFile(filePath, toCsvLine(headers), 'utf8')
        return
      }

      const stat = await fs.stat(filePath)
      if (stat.size === 0) {
        await fs.writeFile(filePath, toCsvLine(headers), 'utf8')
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
    mode: 'csv',
    label: 'локальный CSV (режим разработки)',
    targetLabel: 'локальный CSV (режим разработки)',
    headers,
    async init() {
      await ensure()
    },
    async appendRows(rows) {
      await ensure()
      if (!rows.length) return
      await fs.appendFile(filePath, rows.map(toCsvLine).join(''), 'utf8')
    },
  }
}
