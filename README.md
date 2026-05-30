# GOLD RESERVE — B2B бронирование (MVP)

Telegram Web App для бронирования PS5-клубов и мини-футбольных полей.

**Стек:** FastAPI · SQLAlchemy · SQLite · React (Vite) · aiogram 3 · Telegram Web App

---

## Быстрый старт (Windows, один клик)

1. Установите [Python 3.11–3.12](https://www.python.org/downloads/) (для Telegram-бота) и [Node.js 18+](https://nodejs.org/)
2. Скопируйте настройки: `backend\.env.example` → `backend\.env` и заполните переменные
3. Запустите **`START.bat`** в корне проекта
4. Дождитесь открытия сайта из `WEBAPP_URL` (сервер на порту **8000**)
5. Остановка: **Ctrl+C** в том же окне

Альтернатива (Python):

```bash
python scripts/start.py
```

---

## Переменные окружения (`backend/.env`)

| Переменная | Описание |
|------------|----------|
| `TELEGRAM_BOT_TOKEN` | Токен от [@BotFather](https://t.me/BotFather) |
| `WEBAPP_URL` | HTTPS-адрес фронтенда (ngrok или домен) |
| `ADMIN_IDS` | Telegram user id админа через запятую |
| `TELEGRAM_ADMIN_CHAT_ID` | ID чата для уведомлений (обычно = ваш id) |
| `BOOTSTRAP_SECRET` | Секрет для `POST /admin/bootstrap` |

Пример для локальной разработки с ngrok:

```env
TELEGRAM_BOT_TOKEN=your_token
WEBAPP_URL=https://xxxx.ngrok-free.dev
ADMIN_IDS=123456789
TELEGRAM_ADMIN_CHAT_ID=123456789
```

### BotFather

1. `/setdomain` — укажите домен ngrok (без `https://`)
2. Кнопка Web App в боте ведёт на `WEBAPP_URL` из `.env`

### ngrok

Для Telegram Web App ngrok ведёт на **порт 8080** (Vite + прокси `/api` → `:8000`):

```bash
ngrok http 8080
```

Скопируйте HTTPS-URL в `WEBAPP_URL` в `backend/.env`.

Панель ngrok: http://127.0.0.1:4040

---

## Ручной запуск

Терминал 1 — API + бот:

```bash
cd "путь\к\проекту"
python -m venv venv
venv\Scripts\activate
pip install -r backend/requirements.txt
python -m backend.run
```

Терминал 2 — фронтенд:

```bash
cd frontend
npm install
npm run dev
```

Создать админа:

```bash
python -m backend.create_admin YOUR_TELEGRAM_ID "Ваше имя"
```

---

## Что работает

| Функция | Статус |
|---------|--------|
| Каталог клубов и залов | ✅ |
| Сетка свободного времени (по `open_time` / `close_time` клуба) | ✅ |
| Бронирование: дата, длительность, оплата (наличные / карта) | ✅ |
| Уникальный чек `receipt_id` (#A7B9) | ✅ |
| Telegram-бот: `/start`, кнопка Web App | ✅ |
| Telegram-бот: `/admin`, статистика за день | ✅ |
| Уведомления админам о новой брони (aiogram) | ✅ |
| Уведомление клиенту при подтверждении | ✅ |
| Админ-панель в Web App: подтвердить / отклонить | ✅ |
| Настройка рабочих часов клуба | ✅ |
| Роли `client` / `admin`, защита API (`X-Telegram-Id`) | ✅ |
| Светлая и тёмная тема | ✅ |
| RU / TJ (i18n) | ✅ |

---

## Структура проекта

```
├── START.bat              # запуск демо одним кликом
├── scripts/
│   ├── start-demo.ps1     # основной launcher (Windows)
│   └── start.py           # launcher на Python
├── backend/
│   ├── main.py            # FastAPI
│   ├── run.py             # API + bot (polling)
│   ├── bot/               # aiogram
│   └── .env               # секреты (не коммитить)
├── frontend/              # React + Vite (:8080)
└── logs/                  # логи после START.bat
```

---

## API (кратко)

| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/clubs/` | Список клубов с залами |
| PUT | `/clubs/{id}/hours` | Часы работы (admin) |
| POST | `/bookings/` | Создать бронь |
| GET | `/bookings/?status=pending` | Заявки (admin + заголовок `X-Telegram-Id`) |
| PATCH | `/bookings/{id}/status` | Подтвердить / отклонить (admin) |
| GET | `/users/{telegram_id}` | Профиль пользователя |

---

## Если не запускается

1. **Логи** — папка `logs/` после `START.bat`:
   - `backend.err.log` — ошибки API/бота
   - `frontend.err.log` — ошибки Vite

2. **API не поднялся** — из корня проекта:
   ```bash
   venv\Scripts\python.exe -m backend.run
   ```
   Должно быть: `API :8000 + bot polling`. Не запускайте `python backend\run.py` напрямую.

3. **Порт занят** — закройте старые `python` / `node` или смените порт в `vite.config.js` / `backend/run.py`.

4. **pip warnings (cache)** — скрипт ставит пакеты с `--no-cache-dir`, предупреждения можно игнорировать.

5. **Web App не открывается в Telegram** — нужен HTTPS (ngrok) и `/setdomain` в BotFather.

6. **Админ-панель пустая** — отправьте боту `/start`, проверьте `ADMIN_IDS` в `.env`.

7. **Python 3.14** — API и Web App работают; для бота нужен Python 3.12 или Build Tools + `pip install aiogram`.

---

## Лицензия

MVP для демонстрации. Токен бота не публикуйте в git — только в `backend/.env`.
