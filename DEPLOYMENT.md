# 🚀 Production Deployment Guide

Полное руководство по развёртыванию China Student Portal на production сервере.

## ⚡ Быстрый старт (3 команды)

```bash
# 1. Подготовь систему (только для чистого сервера)
sudo bash scripts/setup-system.sh

# 2. Сгенерируй секреты и создай .env файл
bash scripts/setup-env.sh > secrets.txt
# Скопируй вывод в .env и добавь свои домены/ключи

# 3. Запусти полный деплой
bash scripts/deploy-production.sh
```

**Время: ~15 минут**

---

## 📋 Детальная инструкция

### Шаг 1: Подготовка сервера

**Требования:**
- Ubuntu 20.04+ / Debian 11+
- 2+ CPU cores
- 4+ GB RAM
- 20+ GB disk
- Root доступ

```bash
sudo bash scripts/setup-system.sh
```

**Устанавливает:**
- Docker + Docker Compose
- PostgreSQL client
- Git, curl, jq, nano
- Настраивает UFW firewall

---

### Шаг 2: Конфигурация

#### 2.1 Генерация секретов

```bash
bash scripts/setup-env.sh
```

**Сохрани вывод!** Секреты нельзя восстановить.

#### 2.2 Создание .env файла

```bash
cp .env.production.example .env
nano .env
```

**Обязательно заполни:**

```bash
# Твои домены
APP_HOSTNAME=app.portalchina.ru
SUPABASE_HOSTNAME=api.portalchina.ru

# SSL email
LETSENCRYPT_EMAIL=admin@portalchina.ru

# Секреты (из scripts/generate-secrets.sh)
JWT_SECRET=<из_скрипта>
ANON_KEY=<из_скрипта>
SERVICE_ROLE_KEY=<из_скрипта>
POSTGRES_PASSWORD=<из_скрипта>
FIRST_ADMIN_PASSWORD=<из_скрипта>

# Resend API
RESEND_API_KEY=<твой_ключ>

# S3 Storage (Timeweb.cloud)
S3_BUCKET=<твой_production_bucket>
S3_ACCESS_KEY_ID=<твой_key>
S3_SECRET_ACCESS_KEY=<твой_secret>

# Окружение
NODE_ENV=production
```

#### 2.3 Настройка DNS

Добавь A-записи для доменов:

```
app.portalchina.ru      -> IP_СЕРВЕРА
api.portalchina.ru      -> IP_СЕРВЕРА
monitoring.portalchina.ru -> IP_СЕРВЕРА (опционально)
```

---

### Шаг 3: Деплой

```bash
bash scripts/deploy-production.sh
```

**Что происходит:**
1. ✅ Проверка .env переменных
2. 🐳 Запуск Supabase (13 контейнеров)
3. 🗄️ Применение 21 миграции
4. 📦 Деплой Edge Functions
5. 🎨 Билд и запуск frontend
6. 👤 **Автоматическое создание админа: j0hnni3@id4.tech**
7. 🔒 Запуск Caddy с Let's Encrypt SSL
8. 📊 Опционально: мониторинг (Grafana)

**Время: ~5-7 минут**

---

## ✅ Проверка после деплоя

### Проверь статус контейнеров

```bash
cd deployment
docker compose ps
```

Все контейнеры должны быть `Up` и `healthy`.

### Проверь приложение

```bash
# Приложение
curl -I https://app.portalchina.ru

# API
curl https://api.portalchina.ru/rest/v1/
```

### Войди в систему

- URL: `https://app.portalchina.ru/admin/login`
- Email: `j0hnni3@id4.tech`
- Пароль: смотри `FIRST_ADMIN_PASSWORD` в `.env`

⚠️ **Смени пароль после первого входа!**

---

## 🔧 Управление

### Просмотр логов

```bash
# Приложение
cd deployment/app && docker compose logs -f

# Supabase API
cd deployment/supabase && docker compose logs -f kong

# SSL/HTTPS
cd deployment/caddy && docker compose logs -f
```

### Рестарт сервисов

```bash
# Всё
cd deployment && docker compose restart

# Только приложение
cd deployment/app && docker compose restart

# Только Edge Functions
cd deployment/supabase && docker compose restart functions
```

### Обновление кода

```bash
git pull origin main
cd deployment/app
docker compose build --no-cache
docker compose up -d
```

---

## 🗄️ Бэкапы

### Ручной бэкап

```bash
source .env
pg_dump "$SUPABASE_DB_URL" | gzip > backup-$(date +%Y%m%d).sql.gz
```

### Автоматический бэкап (cron)

```bash
crontab -e

# Каждый день в 3:00
0 3 * * * cd /root/china-student-portal && source .env && pg_dump "$SUPABASE_DB_URL" | gzip > /backups/db-$(date +\%Y\%m\%d).sql.gz
```

---

## 🚨 Troubleshooting

### SSL не работает

```bash
# Проверь DNS
dig app.portalchina.ru

# Проверь Caddy логи
cd deployment/caddy && docker compose logs caddy | grep -i certificate

# Проверь firewall
sudo ufw status
```

### База не отвечает

```bash
cd deployment/supabase
docker compose ps db
docker compose logs db
docker compose restart db
```

### Edge Functions не работают

```bash
cd deployment/supabase
docker compose logs functions
docker compose restart functions
```

---

## 📚 Дополнительно

- **Детальная документация:** [scripts/README.md](scripts/README.md)
- **Инфраструктура:** [docs/infra.md](docs/infra.md)
- **Supabase:** [docs/supabase.md](docs/supabase.md)

---

## 📞 Поддержка

При проблемах создай issue на GitHub с:
- Логами контейнеров (`docker compose logs`)
- Содержимым `.env` (без секретов!)
- Описанием проблемы

---

**Успешного деплоя! 🎉**
