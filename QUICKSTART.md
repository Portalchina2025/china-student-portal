# ⚡ Quick Start Guide

Быстрое развёртывание China Student Portal на production сервере за 3 команды.

## 📋 Требования

- Ubuntu 20.04+ / Debian 11+
- 2+ CPU, 4+ GB RAM, 20+ GB disk
- Root доступ
- Домены настроены (A-записи на IP сервера)

---

## 🚀 Production Deployment (3 команды)

### 1. Установка системных зависимостей

```bash
sudo bash scripts/setup-system.sh
```

**Устанавливает:**
- Docker + Docker Compose
- PostgreSQL client, Git, curl, jq
- Настраивает firewall (UFW)

**Время:** ~5 минут

---

### 2. Интерактивная настройка окружения

```bash
bash scripts/setup-env.sh
```

**Скрипт задаст вопросы и автоматически создаст .env:**

1. **Окружение** (production / development / staging)
2. **Основной домен** (например: portalchina.ru)
3. **Email для SSL** (для Let's Encrypt)
4. **Resend API Key** (для email уведомлений)
5. **S3 настройки** (bucket, access key, secret)
6. **Admin email** (по умолчанию j0hnni3@id4.tech)

**Автоматически генерирует:**
- ✅ JWT_SECRET, ANON_KEY, SERVICE_ROLE_KEY
- ✅ POSTGRES_PASSWORD, DASHBOARD_PASSWORD
- ✅ FIRST_ADMIN_PASSWORD
- ✅ Полный .env файл готовый к использованию!

**Время:** ~2 минуты

---

### 3. Запуск деплоя

```bash
bash scripts/deploy-production.sh
```

**Что происходит:**
- ✅ Проверка конфигурации
- ✅ Запуск Supabase (13 контейнеров)
- ✅ Применение 21 миграции
- ✅ Деплой Edge Functions
- ✅ Билд и запуск frontend
- ✅ **Автоматическое создание админа j0hnni3@id4.tech**
- ✅ Запуск Caddy (SSL автоматически)
- ✅ Опционально: мониторинг

**Время:** ~5-7 минут

---

## ✅ Проверка

### Статус контейнеров

```bash
cd deployment && docker compose ps
```

Все должны быть `Up` и `healthy`.

### Проверка приложения

```bash
curl -I https://app.portalchina.ru
# HTTP/2 200 (SSL работает!)
```

### Логин в систему

- URL: `https://app.portalchina.ru/admin/login`
- Email: `j0hnni3@id4.tech`
- Password: из `.env` → `FIRST_ADMIN_PASSWORD`

---

## 📊 Управление

### Логи

```bash
# Приложение
cd deployment/app && docker compose logs -f

# Supabase API
cd deployment/supabase && docker compose logs -f kong

# SSL
cd deployment/caddy && docker compose logs -f
```

### Рестарт

```bash
# Всё
cd deployment && docker compose restart

# Только фронт
cd deployment/app && docker compose restart
```

### Обновление кода

```bash
git pull origin main
cd deployment/app
docker compose build --no-cache && docker compose up -d
```

---

## 🆘 Troubleshooting

### SSL не работает

```bash
# Проверь DNS
dig app.portalchina.ru

# Проверь логи Caddy
cd deployment/caddy && docker compose logs caddy
```

### База не отвечает

```bash
cd deployment/supabase
docker compose restart db
docker compose logs db
```

### Функции не работают

```bash
cd deployment/supabase
docker compose restart functions
docker compose logs functions
```

---

## 📚 Детальная документация

- **[Production Deployment](DEPLOYMENT.md)** - полное руководство
- **[Scripts Documentation](scripts/README.md)** - все скрипты
- **[Technical Docs](docs/README.md)** - инфраструктура, Supabase

---

**Время полного деплоя: ~15 минут**

**Результат: Работающее приложение с SSL на твоих доменах + автоматически созданный админ**

🎉 **Готово! Приложение работает!**
