# NovaSkill — Telegram-бот для задачи №2

Бот принимает сообщения с email-адресами и добавляет каждый адрес в **Google Sheet**, на лист **«Задача 2»**. Тот же файл может содержать лист «Задание №1» с итогами первой задачи.

- Стек: **Node.js 20.19+**, **grammY** (Telegram Bot API, long polling), **googleapis** для прямого доступа к Google Sheets или **Google Apps Script Web App** без сервисного аккаунта.
- Бот работает через long polling: публичный HTTPS-домен и вебхук не нужны.
- В таблицу попадают: дата/время (МСК), email, имя, Telegram username, Telegram ID, Chat ID, Message ID, Update ID и исходный текст сообщения.

## 1. BotFather: имя и токен

По заданию username бота должен быть вида **@iloyou###**. Telegram требует, чтобы username бота заканчивался на `bot`, поэтому практичный вариант — например, `@iloyou2026bot`.

Текущий деплой использует бота с username **@TestforHarnessbot** (отображаемое имя — `@iloyou2026bot`). Чтобы строго выполнить требование задания, username нужно переименовать:

1. Откройте [@BotFather](https://t.me/BotFather) → `/mybots`.
2. Выберите бота → **Edit Bot** → **Edit Username** (именно Username, не Edit Name).
3. Отправьте, например, `iloyou2026bot`.
4. Проверьте, что ссылка на бота теперь начинается с `t.me/iloyou`. Display name (Edit Name) на username не влияет.

Токен при переименовании не меняется. Если токен был кому-то отправлен (в том числе в чат), после настройки его стоит перевыпустить в BotFather: `/mybots` → бот → **API Token** → **Revoke** — и обновить `.env`.

## 2. Google Sheet: выберите один способ

Создайте Google-таблицу (или возьмите ту же, куда вы положили итоги задачи №1; в ней может быть лист «Задание №1»). Лист «Задача 2» создаётся автоматически.

### Вариант A — Apps Script Web App (рекомендуется)

Не нужен сервисный аккаунт и Google Cloud-проект. Web App работает от имени владельца таблицы, поэтому у бота нет доступа к другим вашим файлам.

1. Откройте нужную Google-таблицу.
2. `Extensions` → `Apps Script`.
3. Удалите шаблон и вставьте код из [`scripts/google-apps-script.gs`](scripts/google-apps-script.gs).
4. Замените `SECRET` на длинную случайную строку, например из `openssl rand -hex 24`.
5. `Deploy` → `New deployment` → тип **Web app**:
   - Description: `NovaSkill email bot`;
   - Execute as: **Me**;
   - Who has access: **Anyone**.
6. Нажмите Deploy, разрешите доступ и скопируйте URL вида `https://script.google.com/macros/s/.../exec`.
7. В `.env`:

```env
STORAGE_MODE=apps_script
APPS_SCRIPT_URL=https://script.google.com/macros/s/.../exec
APPS_SCRIPT_SECRET=та-же-случайная-строка
GOOGLE_SHEET_TAB=Задача 2
```

`doGet` у Web App отвечает `{"ok":true,"service":"novaskill-email-bot"}` — это использует `npm run check`.

### Вариант B — сервисный аккаунт

1. В Google Cloud создайте сервисный аккаунт и скачайте JSON-ключ.
2. Включите Google Sheets API.
3. В настройках доступа таблицы добавьте `client_email` сервисного аккаунта с правом **Редактор**.
4. В `.env`:

```env
STORAGE_MODE=google
GOOGLE_SHEET_ID=https://docs.google.com/spreadsheets/d/ID_ТАБЛИЦЫ/edit
GOOGLE_SERVICE_ACCOUNT_JSON=./service-account.json
# или GOOGLE_SERVICE_ACCOUNT_JSON={...JSON одной строкой...}
GOOGLE_SHEET_TAB=Задача 2
```

Сервисный аккаунт не сможет прочитать Google-таблицу, пока вы не поделитесь ею с его email.

### Вариант C — локальный CSV

Только для проверки без Google:

```env
STORAGE_MODE=csv
CSV_PATH=data/emails.csv
```

## 3. Запуск

```bash
cp .env.example .env
# заполните .env
npm install
npm run check   # проверяет подключение к хранилищу
npm start
```

В консоли появится строка примерно такая:

```
[bot] Запущен @iloyou2026bot; хранилище: Google Apps Script Web App; цель: Google Sheet, лист «Задача 2»
```

Отправьте боту сообщение с адресом:

```
name@example.com
```

Бот ответит подтверждением, а в таблице появится строка. Можно отправить несколько адресов в одном сообщении — каждый станет отдельной строкой. Адреса в подписи к фото/файлу тоже поддерживаются. В исходном тексте письма ищутся все email-адреса.

### Постоянная работа

Локальный запуск удобен для теста. Для работы 24/7 используйте любой сервер/VPS с Node.js или Docker:

```bash
docker compose up -d --build
```

Или `pm2 start src/index.js --name novaskill-email-bot`. Не публикуйте `.env` и JSON сервисного аккаунта.

### Текущий деплой

- VDS: `45.8.145.250` (Ubuntu 24.04), приложение в `/opt/novaskill-email-bot`.
- Сервис systemd: `novaskill-email-bot` (включён в автозапуск, `Restart=always`).
- Бот: [@TestforHarnessbot](https://t.me/TestforHarnessbot).
- Google Sheet: лист «Задача 2» в [таблице](https://docs.google.com/spreadsheets/d/1WH9hHHYAytxB7UVS2Ykhm0KJQsH4ioBZnukiwfqL4oY/edit?usp=sharing).
- На сервере `TELEGRAM_RESOLVE_IP=149.154.167.220`: прямой DNS `api.telegram.org` из этой сети не отвечает.
- На том же VDS на порту 80 опубликован лендинг задания №1: http://murad1110488.fvds.ru/

## Проверка

```bash
npm test
```

Тесты покрывают извлечение email (обычный текст, пересланное письмо, кириллица, несколько адресов, мусор), форматирование даты/строк и сценарии обработчика: запись, несколько адресов, caption, allowlist, отсутствие email.

## Как это работает

`Telegram → grammY (long polling) → extractEmails() → buildTelegramRows() → storage.appendRows()`

- `src/email.js` — поиск email в тексте.
- `src/rows.js` — структура строки и формат даты МСК.
- `src/handler.js` — логика ответа и обработка ошибок.
- `src/storage/googleSheets.js` — прямой Google Sheets API, создаёт лист и шапку.
- `src/storage/appsScript.js` — POST в Web App.
- `src/storage/csv.js` — локальный режим.
- `scripts/google-apps-script.gs` — готовый Apps Script.

## Ограничения и заметки

- Telegram требует суффикс `bot` у username; `@iloyou2026bot` соответствует духу задания «@iloyou###».
- Строки пишутся по одной на каждый найденный email; в исходном сообщении ищутся все адреса.
- `normalizeCell` в Apps Script и формат `@` защищают таблицу от формул в пользовательском тексте.
- Если `api.telegram.org` недоступен из вашей сети, можно задать `TELEGRAM_RESOLVE_IP` — конкретный доступный IP Telegram API. Это локальный обход; для продакшена лучше обычный DNS.
- Для листа «Задача 2» используется шапка из 9 колонок. Если в вашей таблице уже есть лист с таким названием и другой структурой, бот допишет строки под существующими данными.
