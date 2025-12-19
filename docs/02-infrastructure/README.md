# 02-infrastructure — Инфраструктура

Этот раздел описывает как развёрнута система, какие контейнеры работают и как они взаимодействуют.

## Содержание

1. **[Контейнеры](containers.md)** — все Docker контейнеры и их назначение
2. **[Сеть и SSL](networking.md)** — порты, домены, сертификаты
3. **[Файловое хранилище](storage.md)** — S3, buckets, структура файлов
4. **[Окружения](environment.md)** — prod/dev серверы, домены
5. **[Бэкапы](backups.md)** — Postgresus

## Обзор инфраструктуры

Система состоит из нескольких Docker Compose стеков:

```
deployment/
├── docker-compose.yml        # Главный файл (app, caddy, monitoring)
├── supabase/
│   └── docker-compose.yml    # Supabase stack (13 контейнеров)
├── app/
│   └── docker-compose.prod.yml
├── caddy/
│   └── docker-compose.caddy.yml
└── monitoring/
    └── docker-compose.monitoring.yml
```

## Быстрые команды

```bash
# Статус всех контейнеров
cd deployment/supabase && docker compose ps
cd deployment && docker compose ps

# Логи
docker logs -f supabase-kong              # API Gateway
docker logs -f supabase-edge-functions    # Edge Functions
docker logs -f china-student-portal-caddy # Reverse Proxy

# Перезапуск
cd deployment/supabase && docker compose restart
cd deployment && docker compose restart
```

---

→ Начните с [Контейнеры](containers.md)

