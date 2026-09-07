# Активный гражданин

Это курсовая работа: веб-платформа для проведения районных опросов граждан, управления пользователями и просмотра аналитики результатов.

## Описание

«Активный гражданин» позволяет зарегистрированным пользователям участвовать в опросах, привязанных к городу и району. Администраторы, главы районов, редакторы и аналитики получают расширенные возможности в зависимости от роли: создание и редактирование опросов, управление пользователями и просмотр статистики.

Проект состоит из backend-приложения на FastAPI, frontend-приложения на React и базы данных PostgreSQL. Для production-сценария frontend собирается в статические файлы и отдается через Nginx, который также проксирует API-запросы на backend.

## Основные возможности

- регистрация и авторизация пользователей по JWT;
- роли пользователей: администратор, глава района, редактор, аналитик и обычный пользователь;
- территориальная привязка пользователей и опросов к городу и району;
- создание, редактирование, включение, отключение и удаление опросов;
- вопросы с одним вариантом ответа, несколькими вариантами и текстовым ответом;
- запрет повторного голосования в одном опросе;
- просмотр результатов голосования;
- аналитика по опросам и динамике голосований;
- управление пользователями для администратора и главы района;
- подсказки городов и районов через DaData;
- светлая и темная тема интерфейса.

## Технологии

Backend:

- Python 3.13;
- FastAPI;
- SQLAlchemy;
- PostgreSQL;
- Pydantic;
- JWT, python-jose;
- passlib и bcrypt;
- DaData API.

Frontend:

- React 18;
- Vite;
- React Router;
- Nginx.

Инфраструктура:

- Docker;
- Docker Compose;
- PostgreSQL 17.6.

## Структура проекта

```text
.
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── routers/         # API-роутеры
│   │   ├── services/        # интеграции с внешними сервисами
│   │   ├── auth.py          # JWT и проверка прав доступа
│   │   ├── database.py      # подключение к PostgreSQL
│   │   ├── main.py          # точка входа FastAPI
│   │   ├── models.py        # SQLAlchemy-модели
│   │   └── schemas.py       # Pydantic-схемы
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/                # React frontend
│   ├── src/
│   │   ├── api/             # функции для работы с API
│   │   ├── pages/           # страницы приложения
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── activecitizen_initial.sql # SQL-дамп с начальными данными
├── docker-compose.yaml
└── init.sh                  # импорт SQL-дампа в контейнер PostgreSQL
```

## Переменные окружения

Перед запуском создайте файл `.env` в корне проекта:

```env
POSTGRES_DB=activecitizen
POSTGRES_USER=activecitizen
POSTGRES_PASSWORD=activecitizen
SECRET_KEY=change-this-secret-key
DADATA_TOKEN=your-dadata-token
```

`DADATA_TOKEN` нужен для подсказок городов и районов. Если токен не указан, основная функциональность опросов останется доступной, но подсказки адресов могут возвращать пустой список.

## Запуск через Docker Compose

Запустите проект из корневой директории:

```bash
docker compose up --build
```

После запуска будут доступны:

- frontend: `http://localhost`;
- backend API: `http://localhost/api`;
- документация FastAPI: `http://localhost:8000/docs` напрямую к backend-контейнеру.

База данных PostgreSQL доступна на порту `5432`.

## Импорт начальных данных

Если нужно загрузить SQL-дамп `activecitizen_initial.sql`, выполните:

```bash
sh init.sh
```

Скрипт копирует дамп в контейнер `pg-active-citizen` и выполняет импорт в базу `activecitizen`.

## Локальная разработка без Docker

Backend:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

При локальном запуске backend ожидает PostgreSQL по параметрам из `.env` или по значениям по умолчанию:

- `DB_HOST=localhost`;
- `DB_PORT=5432`;
- `DB_NAME=activecitizen`;
- `DB_USER=activecitizen`;
- `DB_PASSWORD=activecitizen`.

## API-модули

- `/api/register`, `/api/login`, `/api/me` - регистрация, вход и текущий пользователь;
- `/api/polls` - список, создание и редактирование опросов;
- `/api/poll-vote` - голосование за опрос;
- `/api/poll-votes/{poll_id}` - ответы текущего пользователя в опросе;
- `/api/results/{question_id}` - результаты по вопросу;
- `/api/users` - управление пользователями;
- `/api/analytics/*` - аналитика голосований;
- `/api/cities` и `/api/cities/{city}/districts` - подсказки территорий.

## Роли и права доступа

- `admin` - полный доступ к пользователям, опросам и аналитике;
- `district_head` - управление пользователями и опросами в рамках своего района;
- `editor` - создание и редактирование опросов в рамках своей территории;
- `analyst` - просмотр аналитики;
- `user` - участие в доступных опросах.

Для пользователей без роли администратора данные фильтруются по указанным городу и району.

## Сборка frontend

```bash
cd frontend
npm run build
```

Результат сборки попадает в `frontend/dist`.
