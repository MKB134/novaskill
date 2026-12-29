/**
 * NovaSkill — задача №2.
 * Вставьте этот код в Google Apps Script, привязанный к Google-таблице
 * (Extensions → Apps Script), замените SECRET и разверните как Web App:
 * Execute as: Me; Who has access: Anyone.
 *
 * Бот будет писать строки в лист «Задача 2» (лист создаётся автоматически).
 */

const SECRET = 'CHANGE_ME';

// Нужен только для отдельного (не привязанного к таблице) скрипта.
// Если скрипт создан через Extensions → Apps Script в самой таблице,
// можно оставить пустым.
const SPREADSHEET_ID = '';

const DEFAULT_TAB = 'Задача 2';
const DEFAULT_HEADERS = [
  'Дата (МСК)',
  'Email',
  'Имя',
  'Telegram username',
  'Telegram ID',
  'Chat ID',
  'Message ID',
  'Update ID',
  'Исходное сообщение',
];

function doGet() {
  return json({ ok: true, service: 'novaskill-email-bot' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json({ ok: false, error: 'Пустой запрос' });
    }
    if (SECRET === 'CHANGE_ME') {
      return json({ ok: false, error: 'В Apps Script не заменён SECRET' });
    }

    const body = JSON.parse(e.postData.contents);

    if (!body || body.secret !== SECRET) {
      return json({ ok: false, error: 'Неверный секрет' });
    }

    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (rows.length === 0) {
      return json({ ok: false, error: 'Нет строк для записи' });
    }

    const headers =
      Array.isArray(body.headers) && body.headers.length ? body.headers : DEFAULT_HEADERS;
    const tabName = body.tab || DEFAULT_TAB;

    lock.waitLock(30000);

    const spreadsheet = getSpreadsheet();
    let sheet = spreadsheet.getSheetByName(tabName);
    if (!sheet) sheet = spreadsheet.insertSheet(tabName);

    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }

    const startRow = sheet.getLastRow() + 1;
    const width = Math.max(headers.length, ...rows.map((row) => row.length));
    const normalized = rows.map((row) => {
      const result = new Array(width).fill('');
      row.forEach((value, index) => {
        result[index] = normalizeCell(value);
      });
      return result;
    });

    const range = sheet.getRange(startRow, 1, normalized.length, width);
    // Храним всё как текст: email, даты и исходные сообщения не должны
    // превращаться в формулы или ссылки.
    range.setNumberFormat('@');
    range.setValues(normalized);
    SpreadsheetApp.flush();

    return json({ ok: true, count: normalized.length });
  } catch (error) {
    return json({ ok: false, error: String((error && error.message) || error) });
  } finally {
    try {
      if (lock.hasLock()) lock.releaseLock();
    } catch (_) {
      // no-op
    }
  }
}

function getSpreadsheet() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  if (SPREADSHEET_ID) return SpreadsheetApp.openById(SPREADSHEET_ID);
  throw new Error(
    'Скрипт не привязан к таблице. Создайте его через Extensions → Apps Script в нужной таблице или укажите SPREADSHEET_ID.',
  );
}

/**
 * Защита от формул в пользовательских строках.
 * Основная защита — формат «@» выше; апостроф добавляем как второй барьер.
 */
function normalizeCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' && value.startsWith('=')) return `'${value}`;
  return value;
}

function json(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
