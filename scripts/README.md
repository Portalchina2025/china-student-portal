# Production Deployment Scripts

Автоматизированные скрипты для развёртывания China Student Portal на production сервере.

## 📋 Быстрый старт

### 1. Подготовка системы (на чистом сервере)

```bash
# Обновление системы и установка Docker
sudo bash scripts/setup-system.sh
```

**Что делает:**
- Обновляет системные пакеты (apt update && apt upgrade)
- Устанавливает Docker и Docker Compose
- Устанавливает PostgreSQL client, Git, curl, jq
- Настраивает firewall (UFW): порты 22, 80, 443

**Время выполнения:** ~5-10 минут

---

### 2. Генерация секретов

```bash
# Генерирует безопасные пароли и JWT токены
bash scripts/setup-env.sh
```

**Что генерирует:**
- `JWT_SECRET` - 64 символа для подписи JWT
- `ANON_KEY` - JWT токен для публичного API
- `SERVICE_ROLE_KEY` - JWT токен для админ операций
- `POSTGRES_PASSWORD` - пароль базы данных
- `DASHBOARD_PASSWORD` - пароль Supabase Studio
- `FIRST_ADMIN_PASSWORD` - пароль для j0hnni3@id4.tech

**⚠️ ВАЖНО:** Скопируй вывод в `.env` файл!

---

### 3. Настройка .env файла

```bash
# Скопируй шаблон
cp .env.production.example .env

# Отредактируй файл
nano .env
```

**Обязательные изменения:**

```bash
# Твои production домены
APP_HOSTNAME=app.portalchina.ru
SUPABASE_HOSTNAME=api.portalchina.ru

# Email для SSL сертификатов
LETSENCRYPT_EMAIL=admin@portalchina.ru

# Вставь секреты из scripts/generate-secrets.sh
JWT_SECRET=<из_скрипта>
ANON_KEY=<из_скрипта>
SERVICE_ROLE_KEY=<из_скрипта>
POSTGRES_PASSWORD=<из_скрипта>
FIRST_ADMIN_PASSWORD=<из_скрипта>

# Твои внешние сервисы
RESEND_API_KEY=<твой_ключ_resend>
S3_BUCKET=<твой_production_bucket>
S3_ACCESS_KEY_ID=<твой_s3_key>
S3_SECRET_ACCESS_KEY=<твой_s3_secret>

# Переменная окружения
NODE_ENV=production
```

---

### 4. Полный деплой

```bash
# Запускает все контейнеры и применяет миграции
bash scripts/deploy-production.sh
```

**Что делает:**
1. Валидирует `.env` переменные
2. Запускает Supabase (13 контейнеров)
3. Применяет 21 миграцию к БД
4. Разворачивает Edge Functions
5. Билдит и запускает frontend
6. **Автоматически создаёт первого админа (j0hnni3@id4.tech)**
7. Запускает Caddy с Let's Encrypt SSL
8. Опционально запускает мониторинг (Grafana)

**Время выполнения:** ~5-7 минут

**✅ После завершения:**
- Приложение: `https://app.portalchina.ru`
- API: `https://api.portalchina.ru`
- Админ логин: `j0hnni3@id4.tech` / пароль из `.env`

---

## 🔧 Дополнительные скрипты

### Применение миграций отдельно

```bash
bash scripts/apply-migrations.sh
```

Применяет все SQL миграции из `deployment/supabase/migrations/` к базе данных.

---

### Создание админа вручную

```bash
bash scripts/create-first-admin.sh
```

Создаёт админа с email и паролем из `.env` файла:
- `FIRST_ADMIN_EMAIL`
- `FIRST_ADMIN_PASSWORD`

---

## 📊 Управление после деплоя

### Проверка статуса

```bash
# Все сервисы
cd deployment && docker compose ps

# Supabase
cd deployment/supabase && docker compose ps

# Приложение
cd deployment/app && docker compose ps

# Caddy
cd deployment/caddy && docker compose ps
```

---

### Просмотр логов

```bash
# Приложение
cd deployment/app && docker compose logs -f

# Supabase API
cd deployment/supabase && docker compose logs -f kong

# Caddy (SSL/HTTPS)
cd deployment/caddy && docker compose logs -f

# Edge Functions
cd deployment/supabase && docker compose logs -f functions
```

---

### Рестарт сервисов

```bash
# Рестарт приложения
cd deployment/app && docker compose restart

# Рестарт всего Supabase
cd deployment/supabase && docker compose restart

# Рестарт только Edge Functions
cd deployment/supabase && docker compose restart functions
```

---

### Обновление кода

```bash
# 1. Получи последние изменения
git pull origin main

# 2. Пересобери и перезапусти приложение
cd deployment/app
docker compose down
docker compose build --no-cache
docker compose up -d

# 3. Примени новые миграции (если есть)
cd ../..
bash scripts/apply-migrations.sh

# 4. Обнови Edge Functions (если изменились)
cp -r deployment/supabase/functions/* deployment/supabase/volumes/functions/
cd deployment/supabase
docker compose restart functions
```

---

## 🔒 SSL/HTTPS

Caddy автоматически получает SSL сертификаты от Let's Encrypt:

1. При первом запуске Caddy запросит сертификаты
2. Процесс занимает 30-60 секунд
3. Сертификаты автоматически обновляются каждые 60 дней

**Проверка SSL:**
```bash
curl -I https://app.portalchina.ru
```

**Логи получения сертификатов:**
```bash
cd deployment/caddy && docker compose logs caddy | grep certificate
```

---

## 🗄️ Бэкапы базы данных

### Ручной бэкап

```bash
source .env
pg_dump "$SUPABASE_DB_URL" > backup-$(date +%Y%m%d-%H%M%S).sql
```

### Восстановление из бэкапа

```bash
source .env
psql "$SUPABASE_DB_URL" < backup-20250101-120000.sql
```

### Автоматические бэкапы (cron)

```bash
# Добавь в crontab
crontab -e

# Бэкап каждый день в 3:00
0 3 * * * cd /root/china-student-portal && source .env && pg_dump "$SUPABASE_DB_URL" | gzip > /backups/db-$(date +\%Y\%m\%d).sql.gz
```

---

## 🚨 Troubleshooting

### Проблема: Контейнеры не стартуют

```bash
# Проверь логи
cd deployment/supabase && docker compose logs

# Проверь порты
netstat -tulpn | grep -E ':(80|443|8000|8080|5432)'

# Убей процессы на портах если заняты
sudo fuser -k 8000/tcp
```

---

### Проблема: SSL сертификаты не получены

```bash
# Проверь DNS
dig app.portalchina.ru

# Проверь firewall
sudo ufw status

# Проверь Caddy логи
cd deployment/caddy && docker compose logs caddy
```

---

### Проблема: База данных не отвечает

```bash
# Проверь статус PostgreSQL
cd deployment/supabase
docker compose ps db

# Посмотри логи
docker compose logs db

# Перезапусти БД
docker compose restart db
```

---

### Проблема: Edge Functions не работают

```bash
# Проверь статус
cd deployment/supabase
docker compose ps functions

# Логи
docker compose logs functions

# Пересоздай functions
docker compose restart functions
```

---

## 📝 Переменные окружения

### Определение окружения

Используй переменную `NODE_ENV` для переключения:

```bash
# Production
NODE_ENV=production

# Development
NODE_ENV=development

# Staging
NODE_ENV=staging
```

Приложение автоматически определяет окружение из `NODE_ENV`.

---

## ✅ Чеклист после деплоя

- [ ] Все контейнеры running и healthy
- [ ] SSL сертификаты получены (https работает)
- [ ] Приложение открывается по https://app.portalchina.ru
- [ ] API отвечает на https://api.portalchina.ru/rest/v1/
- [ ] Админ может залогиниться (j0hnni3@id4.tech)
- [ ] Загрузка файлов работает (S3)
- [ ] Email уведомления отправляются (Resend)
- [ ] Настроены автоматические бэкапы
- [ ] Мониторинг настроен (опционально)

---

## 🆘 Поддержка

При проблемах с деплоем:

1. Проверь логи: `docker compose logs`
2. Проверь `.env` файл (все переменные заполнены?)
3. Проверь DNS записи (домены указывают на сервер?)
4. Проверь firewall (порты 80, 443 открыты?)
5. Создай issue на GitHub с логами

---

**Успешного деплоя! 🚀**
