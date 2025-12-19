# Docker контейнеры

## Обзор

Система состоит из ~20 Docker контейнеров, разделённых на логические группы.

## Supabase Stack

**Расположение:** `deployment/supabase/docker-compose.yml`

| Контейнер | Образ | Порт | Назначение |
|-----------|-------|------|------------|
| `supabase-db` | supabase/postgres:15.8.1.085 | 5432 (внутренний) | PostgreSQL база данных |
| `supabase-kong` | kong:2.8.1 | 8000, 8443 | API Gateway, маршрутизация |
| `supabase-auth` | supabase/gotrue:v2.180.0 | — | Аутентификация, JWT |
| `supabase-rest` | postgrest/postgrest:v13.0.7 | 3000 (внутренний) | REST API для PostgreSQL |
| `supabase-storage` | supabase/storage-api:v1.28.1 | 5000 (внутренний) | Файловое хранилище |
| `supabase-edge-functions` | supabase/edge-runtime:v1.69.14 | — | Edge Functions (Deno) |
| `supabase-realtime` | supabase/realtime:v2.56.0 | — | WebSocket подписки |
| `supabase-studio` | supabase/studio:2025.10.20 | 3000 (внутренний) | Админ-панель БД |
| `supabase-meta` | supabase/postgres-meta:v0.93.0 | 8080 (внутренний) | Метаданные PostgreSQL |
| `supabase-analytics` | supabase/logflare:1.22.6 | 4000 | Логирование |
| `supabase-imgproxy` | darthsim/imgproxy:v3.8.0 | — | Обработка изображений |
| `supabase-vector` | timberio/vector:0.28.1-alpine | — | Агрегация логов |
| `supabase-pooler` | supabase/supavisor:2.7.3 | — | Пул соединений БД |

### Зависимости контейнеров

```
supabase-db
    ↓
supabase-auth, supabase-rest, supabase-storage, supabase-realtime
    ↓
supabase-kong (API Gateway)
    ↓
supabase-edge-functions
```

### Управление

```bash
cd deployment/supabase

# Статус
docker compose ps

# Запуск
docker compose up -d

# Остановка
docker compose stop

# Перезапуск конкретного сервиса
docker compose restart functions

# Логи
docker compose logs -f kong
docker compose logs -f functions
docker compose logs -f db
```

## Application Stack

**Расположение:** `deployment/docker-compose.yml`

| Контейнер | Образ | Порт | Назначение |
|-----------|-------|------|------------|
| `china-student-portal-caddy` | caddy:2-alpine | 80, 443 | Reverse proxy, SSL |
| `china-student-portal-build` | app-app (local) | — | Сборка статики (one-shot) |

### Caddy

Caddy — reverse proxy с автоматическим SSL:

- Проксирует запросы к Supabase API
- Раздаёт статику frontend из `/srv`
- Автоматически получает SSL сертификаты от Let's Encrypt

**Конфигурация:** `deployment/caddy/Caddyfile`

```bash
cd deployment

# Статус
docker compose ps

# Логи
docker compose logs -f caddy

# Перезагрузка конфигурации
docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
```

## Monitoring Stack

**Расположение:** `deployment/monitoring/docker-compose.monitoring.yml`

| Контейнер | Образ | Порт | Назначение |
|-----------|-------|------|------------|
| `china-student-portal-prometheus` | prom/prometheus | 9090 | Сбор метрик |
| `china-student-portal-grafana` | grafana/grafana | 3000 | Визуализация |
| `china-student-portal-node-exporter` | prom/node-exporter | 9100 | Метрики хоста |
| `china-student-portal-cadvisor` | gcr.io/cadvisor/cadvisor | 8081 | Метрики контейнеров |

### Доступ

- **Grafana:** https://grafana.app.portalchina.ru
- **Prometheus:** http://localhost:9090 (только локально)

## Вспомогательные сервисы

| Контейнер | Образ | Порт | Назначение |
|-----------|-------|------|------------|
| `china-student-portal-postgresus` | rostislavdugin/postgresus | 4005 | UI для бэкапов PostgreSQL |

## Volumes

### Supabase Volumes

| Volume | Путь в контейнере | Назначение |
|--------|-------------------|------------|
| `db-data` | /var/lib/postgresql/data | Данные PostgreSQL |
| `functions` | /home/deno/functions | Edge Functions код |
| `storage` | /var/lib/storage | Локальный кэш Storage |

### App Volumes

| Volume | Путь в контейнере | Назначение |
|--------|-------------------|------------|
| `static-files` | /srv | Собранная статика frontend |
| `caddy-config` | /config | Конфигурация Caddy |
| `caddy-data` | /data | SSL сертификаты |

## Health Checks

Контейнеры имеют health checks:

```bash
# Проверка здоровья
docker inspect supabase-kong --format '{{.State.Health.Status}}'
docker inspect supabase-db --format '{{.State.Health.Status}}'

# Все контейнеры со статусом
docker ps --format "table {{.Names}}\t{{.Status}}"
```
