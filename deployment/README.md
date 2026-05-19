# Deployment

Модульная структура для деплоя всех сервисов проекта.
Два контура: **dev** (hot reload) и **prod** (статика).

## Структура

```
deployment/
├── docker-compose.prod.yml            # Entry point для продакшена
├── docker-compose.dev.yml             # Entry point для разработки
├── .env -> ../.env                    # Симлинк на .env в корне проекта
├── app/
│   ├── Dockerfile                     # Multi-stage: dev (Vite HMR) / build (статика)
│   ├── docker-compose.app.dev.yml     # App: Vite dev server с hot reload
│   └── docker-compose.app.prod.yml    # App: сборка статики в volume
├── caddy/
│   ├── Dockerfile                     # Кастомный образ Caddy с caddy-dns/timeweb
│   ├── Caddyfile.dev                  # Проксирование на Vite (HMR/WebSocket)
│   ├── Caddyfile.prod                 # Раздача статики, RSA-4096 SSL, access-логи
│   ├── docker-compose.caddy.dev.yml   # Caddy для dev
│   └── docker-compose.caddy.prod.yml  # Caddy для prod (custom build + static volume)
├── monitoring/
│   ├── docker-compose.monitoring.yml  # Prometheus, Grafana, cAdvisor, Node Exporter
│   ├── prometheus.yml                 # Включает scrape caddy:2019/metrics
│   └── ...
└── supabase/                          # Supabase (отдельный стек)
    ├── docker-compose.yml
    ├── migrations/
    └── volumes/functions/
```

## Быстрый старт

### Development (hot reload)

```bash
cd deployment
docker compose -f docker-compose.dev.yml up -d
```

- Vite dev server на порте 8080, исходники монтируются volume
- Caddy проксирует `https://${APP_HOSTNAME}` → `localhost:8080`
- HMR и WebSocket работают через Caddy

### Production (статика)

```bash
cd deployment

# 1. Собрать статику
docker compose -f docker-compose.prod.yml build app

# 2. Скопировать в volume
docker compose -f docker-compose.prod.yml run --rm app

# 3. Запустить Caddy + мониторинг
docker compose -f docker-compose.prod.yml up -d
```

- App собирает `npm run build`, копирует `dist/` в volume `static-files`
- Caddy раздаёт статику из `/srv` с gzip и SPA fallback

### Обновление фронтенда на проде

```bash
cd deployment
docker compose -f docker-compose.prod.yml build app --no-cache
docker compose -f docker-compose.prod.yml run --rm app
docker compose -f docker-compose.prod.yml restart caddy
```

## Caddy (кастомный образ)

Caddy собирается из кастомного Docker-образа с DNS-плагином `caddy-dns/timeweb` для поддержки wildcard-сертификатов через DNS-challenge.

**Зачем:** wildcard-сертификат `*.app.portalchina.ru` нельзя получить через HTTP-challenge — нужен DNS-challenge. Плагин `caddy-dns/timeweb` автоматически создаёт TXT-записи в Timeweb Cloud DNS.

**Сборка образа:**
```bash
cd deployment/caddy
docker compose -f docker-compose.caddy.prod.yml build caddy
```

**Особенности:**
- Образ: `china-student-portal-caddy:custom` (собирается из `deployment/caddy/Dockerfile`)
- SSL: RSA-4096 (для совместимости с ТСПУ) вместо ECDSA
- Access-логи: JSON в `/data/access.log` (ротация 50MiB × 5 файлов)
- Prometheus-метрики: `:2019/metrics`
- Wildcard catch-all: `*.app.portalchina.ru` → редирект на `app.portalchina.ru`

**Обязательная переменная:** `TIMEWEB_API_TOKEN` (API-токен Timeweb Cloud)

---

## Переменные окружения

`.env` должен быть в **корне проекта**. Симлинк `deployment/.env` → `../.env`.

```bash
# Для прода: скопировать шаблон
cp .env.production.example .env
# Заполнить реальные значения
```

### Ключевые переменные

| Переменная | Описание | Пример |
|---|---|---|
| `APP_HOSTNAME` | Домен приложения | `app.portalchina.ru` |
| `SUPABASE_HOSTNAME` | Домен Supabase API | `api.app.portalchina.ru` |
| `ANON_KEY` | Supabase Anonymous Key | `eyJ...` |
| `LETSENCRYPT_EMAIL` | Email для SSL сертификатов | `tech@portalchina.ru` |
| `TIMEWEB_API_TOKEN` | API-токен Timeweb Cloud (DNS-challenge для wildcard SSL) | `eyJ...` |

Docker Compose конфиги используют `ANON_KEY` напрямую из `.env` — не нужно дублировать в `VITE_SUPABASE_ANON_KEY`.

## Supabase

Управляется отдельным стеком в `deployment/supabase/`.
Caddy ожидает Kong API Gateway на `localhost:8000`.

### Миграции

```bash
source .env && psql "$SUPABASE_DB_URL" -f deployment/supabase/migrations/00024_admission_modules.sql
```

### Edge Functions

```bash
cd deployment/supabase
docker compose restart functions
```

## Мониторинг

- **Prometheus** (9090) — сбор метрик
- **Grafana** (3000) — визуализация: `https://${GRAFANA_HOSTNAME}`
- **Node Exporter** (9100) — метрики системы
- **cAdvisor** (8081) — метрики Docker контейнеров
- **Postgresus** (4005) — бэкапы PostgreSQL
