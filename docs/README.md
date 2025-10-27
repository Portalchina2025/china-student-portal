# 📚 Документация China Student Portal

Полная техническая документация проекта.

## 🚀 Быстрый старт

- **[Production Deployment Guide](../DEPLOYMENT.md)** - полное руководство по развёртыванию на production
- **[Quick Commands Cheatsheet](CHEATSHEET.md)** - частые команды для быстрого доступа

## 📖 Основные разделы

### Инфраструктура

- **[Infrastructure Guide](infra.md)** - Docker контейнеры, управление сервисами, volumes, networks
- **[Supabase Guide](supabase.md)** - база данных, миграции, Edge Functions, RLS политики
- **[Monitoring Setup](monitoring.md)** - Grafana + Prometheus настройка и дашборды

### Разработка

- **[Storage Architecture](storage-architecture.md)** - файловое хранилище (S3 + Supabase Storage)
- **[Project Instructions (CLAUDE.md)](../CLAUDE.md)** - инструкции для AI ассистента и разработчиков

### Project Management

- **[Project State](../.project/management/01-PROJECT-STATE.md)** - текущее состояние, метрики, завершённые задачи
- **[Backlog](../.project/management/02-BACKLOG.md)** - полный бэклог задач с приоритетами
- **[Current Sprint](../.project/management/04-CURRENT_SPRINT.md)** - текущий спринт и прогресс
- **[Decisions Log](../.project/management/05-DECISIONS.md)** - архитектурные и технические решения
- **[Known Problems](../.project/management/05-PROBLEMS.md)** - известные проблемы и блокеры

### Требования

- **[Business Requirements](project-requirements/business-task.md)** - полные функциональные требования проекта

## 🛠 Скрипты автоматизации

Все скрипты находятся в папке [scripts/](../scripts/)

| Скрипт | Описание | Использование |
|--------|----------|---------------|
| [setup-system.sh](../scripts/setup-system.sh) | Установка Docker, зависимостей, настройка firewall | `sudo bash scripts/setup-system.sh` |
| [generate-secrets.sh](../scripts/generate-secrets.sh) | Генерация production секретов (JWT, пароли) | `bash scripts/generate-secrets.sh` |
| [apply-migrations.sh](../scripts/apply-migrations.sh) | Применение всех SQL миграций к БД | `bash scripts/apply-migrations.sh` |
| [deploy-production.sh](../scripts/deploy-production.sh) | Полный production деплой (все контейнеры + миграции) | `bash scripts/deploy-production.sh` |
| [create-first-admin.sh](../scripts/create-first-admin.sh) | Создание первого админа через Edge Function | `bash scripts/create-first-admin.sh` |

**Детальная документация:** [scripts/README.md](../scripts/README.md)

## 📁 Структура документации

```
docs/
├── README.md                    # Этот файл - индекс документации
├── supabase.md                  # Supabase setup & operations
├── infra.md                     # Docker infrastructure
├── monitoring.md                # Grafana + Prometheus
├── storage-architecture.md      # File storage design
├── CHEATSHEET.md                # Quick reference commands
└── project-requirements/
    └── business-task.md         # Business requirements
```

## 🔗 Полезные ссылки

### Internal Documentation
- [Main README](../README.md) - основная информация о проекте
- [Deployment Guide](../DEPLOYMENT.md) - production deployment
- [Claude Instructions](../CLAUDE.md) - AI assistant & developer guidelines

### External Resources
- [Supabase Self-Hosting Docs](https://supabase.com/docs/guides/self-hosting/docker)
- [Caddy Documentation](https://caddyserver.com/docs/)
- [Docker Compose Reference](https://docs.docker.com/compose/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

## 🔑 Ключевые концепции

### Self-Hosted Supabase

Проект использует **self-hosted Supabase** в Docker (не cloud версию):
- 13 контейнеров (Kong, PostgreSQL, Storage, Auth, Functions, etc.)
- Локация: `deployment/supabase/`
- Миграции применяются через psql: `source .env && psql "$SUPABASE_DB_URL" -f migration.sql`
- Edge Functions деплоятся через копирование в volume и рестарт

### S3 Storage Backend

Supabase Storage настроен на внешний S3 (Timeweb.cloud):
- Bucket: production/dev buckets
- Структура: `bucket/stub/bucket-name/category/file`
- Два основных бакета: `documents` (приватный), `useful-files` (публичный)

### Environment Detection

Определение окружения через переменную `NODE_ENV`:
- `production` - production mode
- `development` - dev mode
- `staging` - staging mode

### Docker Compose Модульная структура

```
deployment/
├── docker-compose.yml           # Main (includes all)
├── app/docker-compose.app.yml   # Frontend
├── caddy/docker-compose.caddy.yml # Reverse proxy + SSL
├── monitoring/docker-compose.monitoring.yml # Metrics
└── supabase/docker-compose.yml  # Backend stack
```

## 🆘 Получение помощи

1. **Проверь релевантную документацию** в этой папке
2. **Посмотри troubleshooting секции** в [infra.md](infra.md) и [supabase.md](supabase.md)
3. **Проверь логи**: `docker compose logs <service>`
4. **Проверь статус**: `docker compose ps`
5. **Создай issue** на GitHub с описанием проблемы и логами

## 📝 Contributing to Documentation

При обновлении инфраструктуры или процессов:

1. Обнови соответствующий файл документации
2. Добавь ссылки в [CLAUDE.md](../CLAUDE.md) если нужно
3. Обнови примеры команд и конфигураций
4. Протестируй команды перед добавлением в документацию

---

**Обновлено:** 2025-10-27
**Версия документации:** 2.0
