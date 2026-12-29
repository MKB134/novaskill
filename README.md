# NovaSkill — тестовое задание

Две связанные задачи:

1. **Интерактивный отчёт-лендинг** — стоит ли переходить с аутсорса на собственную команду продаж, с wow-анимациями и 3D-визуализацией.
2. **Telegram-бот** — принимает email-адреса от пользователей и пишет их в Google Таблицу.

---

## 🔗 Живые ссылки

| Что | Ссылка |
|---|---|
| 🖥 Задача 1 — сайт (продакшн) | **http://45.8.145.250/** |
| 🤖 Задача 2 — Telegram-бот | **[@TestforHarnessbot](https://t.me/TestforHarnessbot)** |
| 📊 Google Таблица (лист «Задача 2») | [docs.google.com/spreadsheets/d/1WH9hHHYAytxB7UVS2Ykhm0KJQsH4ioBZnukiwfqL4oY](https://docs.google.com/spreadsheets/d/1WH9hHHYAytxB7UVS2Ykhm0KJQsH4ioBZnukiwfqL4oY/edit?usp=sharing) |

---

## 📁 Структура репозитория

```
novaskill/
├── task1-sales-report/   # Задача 1 — статический сайт (сборка + превью)
│   ├── index.html
│   ├── favicon.svg
│   ├── assets/           # JS, CSS, шрифты
│   └── docs/             # скриншоты для README
│
└── task2-email-bot/      # Задача 2 — Telegram-бот (полные исходники)
    ├── src/              # логика бота
    ├── test/             # unit-тесты
    ├── scripts/          # готовый Google Apps Script
    ├── package.json
    ├── Dockerfile
    ├── docker-compose.yml
    ├── .env.example      # шаблон конфигурации (без секретов)
    └── README.md         # подробная документация бота
```

---

## Задача 1 — интерактивный отчёт «Свой отдел продаж»

Адаптивный лендинг с разбором потока лидов, воронки, скорости ответа и расчётом штата собственного отдела продаж.

**Особенности:**

- wow-эффект: анимации при скролле, cursor-glow, плавные переходы;
- 3D-визуализация воронки и метрик (CSS 3D-трансформации, tilt по курсору);
- тёмная неоновая тема, адаптив под мобильные;
- чистый статический сайт без бэкенда — разворачивается любым веб-сервером.

**Превью:**

<div align="center">
  <img src="task1-sales-report/docs/preview-desktop.png" alt="Десктоп-превью" width="70%" />
  <img src="task1-sales-report/docs/preview-mobile.png" alt="Мобильное превью" width="24%" />
</div>

**Локальный запуск:**

```bash
cd task1-sales-report
npx serve .          # http://localhost:3000
# или любой статический сервер:
python3 -m http.server 8080
```

---

## Задача 2 — Telegram-бот «Email → Google Таблица»

Бот принимает сообщения с email-адресами (один или несколько, в тексте или подписи к файлу) и добавляет каждый адрес отдельной строкой в Google Sheet на лист **«Задача 2»**.

**Стек:** Node.js 20+, [grammY](https://grammy.dev/), long polling, Google Apps Script Web App (или прямой Google Sheets API через `googleapis`).

**Колонки таблицы:**

`Дата (МСК) · Email · Имя · Telegram username · Telegram ID · Chat ID · Message ID · Update ID · Исходное сообщение`

**Быстрый старт:**

```bash
cd task2-email-bot
cp .env.example .env      # заполнить TELEGRAM_BOT_TOKEN и способ хранения
npm install
npm run check             # проверка подключения к хранилищу
npm start
```

Полная инструкция (BotFather, три способа подключения Google Таблиц, Docker, тесты) — в **[task2-email-bot/README.md](task2-email-bot/README.md)**.

---

## 🚀 Деплой (текущий продакшн)

- **VDS:** `45.8.145.250` — Ubuntu 24.04, Nginx (порт 80) + systemd.
- **Задача 1:** Nginx отдаёт `/var/www/novaskill-sales-report` → `http://45.8.145.250/`.
- **Задача 2:** systemd-сервис `novaskill-email-bot` (автозапуск, `Restart=always`), приложение в `/opt/novaskill-email-bot`.
- **Обход блокировки DNS:** на сервере `TELEGRAM_RESOLVE_IP=149.154.167.220`, т.к. прямой DNS `api.telegram.org` из этой сети не резолвится.

Бот работает через long polling, поэтому публичный HTTPS-домен и вебхук не нужны.

---

## 🧰 Технологии

- **Task 1:** HTML, CSS, JavaScript (Vite), 3D-трансформации, адаптивная вёрстка.
- **Task 2:** Node.js (ESM), grammY, googleapis, Google Apps Script, Docker, systemd.

---

## ⚠️ Безопасность

- Файл `.env` и JSON-ключи сервисного аккаунта **никогда не коммитятся** (см. `.gitignore`).
- В репозитории — только `.env.example` с плейсхолдерами.
- Токен бота, секрет Apps Script и OAuth-токены находятся только на сервере.
