# Бот для учёта замены батарей

Минимальный личный Telegram-бот и Mini App: QR сканер, ручной ввод номера байка, список пар с удалением и текстовый итог в чате. Список хранится только в браузере во время открытой сессии; SQLite не требуется.

## Локальный запуск

1. Установите зависимости: `npm install`.
2. Создайте локальный файл окружения: `cp .env.example .env`, затем откройте его в редакторе и заполните `BOT_TOKEN`. Получить токен можно у [@BotFather](https://t.me/BotFather). Не отправляйте токен в чат и не добавляйте `.env` в Git.
3. Mini App должен быть доступен по публичному HTTPS адресу. Для локальной проверки откройте туннель к порту `5173`, например командой `cloudflared tunnel --protocol http2 --url http://localhost:5173`. Скопируйте hostname из выданного HTTPS адреса без `https://` и `/`.
4. В другом окне терминала запустите Vite, разрешив только этот hostname: `VITE_ALLOWED_HOSTS=ваш-hostname npm run web:dev -- --host 0.0.0.0`. Например, значение может оканчиваться на `.trycloudflare.com`.
5. Укажите полный HTTPS адрес туннеля в `WEB_APP_URL` в `.env`. Перезапустите бота после изменения `.env`.
6. Выполните `npm run dev`, откройте личный чат с ботом и отправьте `/start`. Нажмите кнопку приложения и разрешите доступ к камере. Для завершения локальной работы остановите туннель и процессы клавишами `Ctrl+C`.

Публичный адрес временного туннеля меняется при новом запуске. При смене адреса обновите и `WEB_APP_URL`, и `VITE_ALLOWED_HOSTS`.

## Развёртывание на Vercel

Проект размещает Mini App как статический сайт, а Telegram-бот обрабатывает запросы через Vercel Function `/api/telegram`. В production бот использует webhook; постоянный локальный процесс запускать не нужно. Конфигурация сборки находится в `vercel.json`.

1. Загрузите репозиторий в GitHub, импортируйте его в Vercel и выполните первый deploy. Vercel использует `npm run build` и каталог `dist`.
2. В проекте Vercel откройте **Analytics → Web Analytics** и нажмите **Enable**. Приложение подключает `@vercel/analytics`; после включения выполните новый production deploy, чтобы Vercel добавил маршруты сбора данных.
3. В **Project Settings → Environment Variables** добавьте для Production:
   - `BOT_TOKEN` — токен от [@BotFather](https://t.me/BotFather).
   - `WEB_APP_URL` — HTTPS URL production-деплоя, например `https://your-project.vercel.app`, без завершающего `/`.
   - `TELEGRAM_WEBHOOK_SECRET` — секрет для проверки входящих webhook-запросов. Сгенерируйте, например, командой `openssl rand -hex 32`.
4. Выполните redeploy после добавления переменных окружения, если новый deploy ещё не был выполнен после включения аналитики.
5. В терминале задайте переменные `BOT_TOKEN`, `WEB_APP_URL` и `TELEGRAM_WEBHOOK_SECRET` теми же значениями, что указали в Vercel. Не записывайте их в Git. Затем установите webhook:

   ```sh
   curl -sS -X POST "https://api.telegram.org/bot${BOT_TOKEN}/setWebhook" \
     --data-urlencode "url=${WEB_APP_URL}/api/telegram" \
     --data-urlencode "secret_token=${TELEGRAM_WEBHOOK_SECRET}" \
     --data-urlencode 'allowed_updates=["message"]'
   ```

6. Проверьте адрес webhook командой `curl -sS "https://api.telegram.org/bot${BOT_TOKEN}/getWebhookInfo"`, затем откройте бота в Telegram, отправьте `/start` и проверьте отправку итогового списка замен.

Локальная разработка остаётся на long polling: `npm run dev`. Telegram не принимает long polling и webhook одновременно. Для локального запуска при активном webhook удалите его командой `curl -sS -X POST "https://api.telegram.org/bot${BOT_TOKEN}/deleteWebhook"`. Пока webhook удалён, production-бот не получает обновления; после локальной проверки снова выполните команду `setWebhook` выше.

Храните токены и webhook-секрет в Vercel Environment Variables и локальном `.env`, не коммитьте их.

## Архитектура веб-приложения

Mini App использует React Router Data Mode (`createBrowserRouter` и `RouterProvider`).
Маршруты объявлены в `web/app/router/routes.tsx`: `/` перенаправляет на
`/replacement`, `/count` открывает подсчёт; `/replacement-2` и `/count-2`
сохраняют прежние пустые вкладки. Неизвестный URL показывает страницу 404.
Vercel сначала обрабатывает существующие файлы и API, затем отдаёт SPA для вложенных URL.

Код в `web/` организован по Feature-Sliced Design:

- `app` — инициализация, layout, маршруты и глобальные стили.
- `pages` — композиция страниц маршрутизатора.
- `widgets` — нижняя навигация.
- `features` — замена и подсчёт батарей.
- `entities/session` — данные текущей сессии: пары и черновики форм.
- `shared` — UI-примитивы, QR-сканер и адаптер Telegram WebApp.

Импорты направлены от верхних слоёв к нижним; слайсы доступны через `index.ts`.
Провайдер сессии живёт в общем layout: переходы и история браузера сохраняют данные
форм, перезагрузка страницы сбрасывает их. При уходе со страницы замены сканер
уничтожается и освобождает камеру. Серверные `src/` и `api/` остаются отдельно.

## Проверки и форматирование

- `npm run lint` — ESLint: TypeScript, React Hooks и ошибки в коде.
- `npm run lint:fix` — автоматическое исправление поддерживаемых правил ESLint.
- `npm run format` — форматирование проекта через Prettier.
- `npm run format:check` — проверка форматирования без изменения файлов.
- `npm run build` — проверка типов и production-сборка.
- `npm test` — тесты.

Перед коммитом запускайте `npm run lint` и `npm run format:check`.
Настройки находятся в `eslint.config.js` и `.prettierrc.json`;
правила форматирования ESLint отключены через `eslint-config-prettier`.
