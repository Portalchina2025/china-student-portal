# Deployment Scripts

Скрипты для первоначальной настройки сервера и генерации конфигурации.

## Быстрый старт

### 1. Настройка системы (один раз)

```bash
sudo bash scripts/setup-system.sh
```

Что делает:
- Устанавливает Docker и Docker Compose
- Настраивает права доступа
- Проверяет системные требования

### 2. Генерация конфигурации

```bash
bash scripts/setup-env.sh
```

Что делает:
- Интерактивно запрашивает все необходимые параметры (домены, пароли, ключи S3)
- Генерирует JWT секреты и ключи Supabase
- Создаёт два `.env` файла:
  - `.env` в корне - для frontend (Vite) и Caddy
  - `deployment/supabase/.env` - для Docker контейнеров Supabase
- Создаёт симлинк `deployment/.env -> ../.env`

После выполнения получите готовые конфигурационные файлы.

### 3. Деплой через Docker Compose

Запускайте сервисы вручную через docker compose:

```bash
# Запуск Supabase (база данных, API, auth, storage, functions)
cd deployment/supabase
docker compose up -d

# Запуск приложения, Caddy (SSL) и monitoring
cd ../
docker compose up -d

# Применить миграции базы данных
cd ../..
source .env
supabase db push --db-url "$SUPABASE_DB_URL"

# Создать первого админа (подождите 30-60 секунд после запуска Supabase)
bash scripts/create-first-admin.sh
```

## Дополнительные скрипты

### `generate-secrets.sh`

Генерирует только секреты (без интерактивных вопросов):

```bash
bash scripts/generate-secrets.sh
```

Выводит JWT_SECRET, ANON_KEY, SERVICE_ROLE_KEY, пароли и т.д.

### `create-first-admin.sh`

Создаёт первого администратора через Edge Function:

```bash
bash scripts/create-first-admin.sh
```

Использует переменные `FIRST_ADMIN_EMAIL` и `FIRST_ADMIN_PASSWORD` из `.env`.

### `apply-migrations.sh`

Применяет все SQL миграции из `deployment/supabase/migrations/`:

```bash
bash scripts/apply-migrations.sh
```

## Управление сервисами

### Проверка статуса

```bash
# Все сервисы (app, caddy, monitoring)
cd deployment
docker compose ps

# Supabase
cd deployment/supabase
docker compose ps
```

### Логи

```bash
# App
cd deployment
docker compose logs -f app

# Supabase Kong (API Gateway)
cd deployment/supabase
docker compose logs -f kong

# Caddy (SSL/HTTPS)
cd deployment
docker compose logs -f caddy
```

### Перезапуск

```bash
# Перезапустить отдельный сервис
cd deployment
docker compose restart app

# Перезапустить Supabase
cd deployment/supabase
docker compose restart

# Перезапустить всё
cd deployment
docker compose restart
cd supabase && docker compose restart
```

### Остановка

```bash
# Остановить app, caddy, monitoring
cd deployment
docker compose stop

# Остановить Supabase
cd deployment/supabase
docker compose stop
```

### Удаление (с данными!)

```bash
cd deployment
docker compose down -v  # Удалит volumes с данными!

cd deployment/supabase
docker compose down -v  # Удалит базу данных!
```

## Структура окружения

### Корневой `.env` (для frontend и Caddy)

Содержит:
- `APP_HOSTNAME`, `SUPABASE_HOSTNAME` - домены
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` - для React приложения
- `LETSENCRYPT_EMAIL` - для SSL сертификатов
- `SUPABASE_DB_URL` - для миграций через Supabase CLI

### `deployment/supabase/.env` (для Docker контейнеров)

Содержит:
- `POSTGRES_PASSWORD`, `JWT_SECRET` - базовые секреты
- `ANON_KEY`, `SERVICE_ROLE_KEY` - ключи Supabase
- Настройки для 13 Docker контейнеров (Kong, GoTrue, PostgREST, Storage и т.д.)
- S3 конфигурация (Timeweb.cloud)
- SMTP настройки
- Edge Functions переменные (`RESEND_API_KEY`, `APP_URL`)

### Симлинк `deployment/.env`

Указывает на `../.env` чтобы Docker Compose в `deployment/docker-compose.yml` видел переменные для app, caddy и monitoring.

## Обновление кода

```bash
git pull origin main

# Пересобрать app контейнер
cd deployment
docker compose build app --no-cache
docker compose up -d app

# Перезапустить Edge Functions (если изменились)
cd deployment/supabase
docker compose restart functions
```

## Бэкапы

```bash
# Дамп базы данных
source .env
pg_dump "$SUPABASE_DB_URL" > backup-$(date +%Y%m%d).sql

# Или через Supabase CLI
supabase db dump --db-url "$SUPABASE_DB_URL" -f backup.sql
```

## Отладка

### Supabase недоступен

1. Проверьте логи Kong (API Gateway):
   ```bash
   cd deployment/supabase && docker compose logs kong
   ```

2. Проверьте что база данных запустилась:
   ```bash
   docker compose logs db
   ```

3. Проверьте health контейнеров:
   ```bash
   docker compose ps
   ```

### SSL не работает

1. Проверьте логи Caddy:
   ```bash
   cd deployment && docker compose logs caddy
   ```

2. Убедитесь что DNS записи настроены (A записи → IP сервера)

3. Проверьте открытые порты 80 и 443

### Edge Functions не работают

1. Проверьте логи functions контейнера:
   ```bash
   cd deployment/supabase && docker compose logs functions
   ```

2. Убедитесь что функции скопированы в `volumes/functions/`

3. Проверьте переменные окружения в `deployment/supabase/.env`:
   - `RESEND_API_KEY`
   - `APP_URL`
   - `EMAIL_FROM`
