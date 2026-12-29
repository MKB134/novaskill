import { createAppsScriptStorage } from './appsScript.js'
import { createCsvStorage } from './csv.js'
import { createGoogleSheetsStorage } from './googleSheets.js'

export function createStorage(config) {
  switch (config.mode) {
    case 'google':
      return createGoogleSheetsStorage(config)
    case 'apps_script':
      return createAppsScriptStorage(config)
    case 'csv':
      return createCsvStorage({ filePath: config.path })
    default:
      throw new Error(`Неизвестный режим хранилища: ${config.mode}`)
  }
}
