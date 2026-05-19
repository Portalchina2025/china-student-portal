# Сеть и SSL

## Окружения и домены

### Production (185.104.112.60)

| Домен | Сервис | Проксируется в |
|-------|--------|----------------|
| `app.portalchina.ru` | Frontend | Статика из `/srv` |
| `api.app.portalchina.ru` | Supabase API | Kong `:8000` |
| `grafana.app.portalchina.ru` | Мониторинг | Grafana `:3000` |
| `postgresus.app.portalchina.ru` | Бэкапы БД | Postgresus `:4005` |

### Development (87.249.50.186)

| Домен | Сервис | Проксируется в |
|-------|--------|----------------|
| `app-dev.portalchina.ru` | Frontend | Статика из `/srv` |
| `supabase.app-dev.portalchina.ru` | Supabase API | Kong `:8000` |
| `grafana.app-dev.portalchina.ru` | Мониторинг | Grafana `:3000` |
| `postgresus.app-dev.portalchina.ru` | Бэкапы БД | Postgresus `:4005` |

## Порты

### Внешние порты (доступны извне)

| Порт | Сервис | Протокол | Назначение |
|------|--------|----------|------------|
| 22 | SSH | TCP | Удалённый доступ |
| 80 | Caddy | HTTP | Редирект на HTTPS |
| 443 | Caddy | HTTPS | Основной трафик |

### Внутренние порты (только Docker network)

| Порт | Сервис | Назначение |
|------|--------|------------|
| 8000 | Kong | API Gateway |
| 5432 | PostgreSQL | База данных |
| 3000 | Studio / Grafana | Админ-панели |
| 9090 | Prometheus | Метрики |
| 9100 | Node Exporter | Метрики хоста |
| 4000 | Analytics | Логи |
| 4005 | Postgresus | Бэкапы UI |
| 2019 | Caddy Admin | Prometheus-метрики |

## Схема сети

```
                     ИНТЕРНЕТ
                         │
                         ▼
              ┌─────────────────────┐
              │     FIREWALL        │
              │   (порты 80, 443)   │
              └──────────┬──────────┘
                         │
                         ▼
              ┌─────────────────────┐
              │   CADDY (custom)    │
              │    (порты 80, 443)  │
              │   RSA-4096 SSL      │
              │   DNS-challenge     │
              │   Let's Encrypt     │
              └──────────┬──────────┘
                         │
         ┌───────────────┼───────────────┐
         ▼               ▼               ▼
    ┌─────────┐    ┌──────────┐    ┌──────────┐
    │  /srv   │    │  :8000   │    │  :3000   │
    │ статика │    │   Kong   │    │ Grafana  │
    └─────────┘    └────┬─────┘    └──────────┘
                        │
        ┌───────────────┼───────────────┐
        ▼               ▼               ▼
   ┌─────────┐    ┌──────────┐    ┌──────────┐
   │  Auth   │    │   REST   │    │ Storage  │
   │ :9999   │    │  :3000   │    │  :5000   │
   └────┬────┘    └────┬─────┘    └────┬─────┘
        │              │               │
        └──────────────┼───────────────┘
                       ▼
              ┌─────────────────┐
              │   PostgreSQL    │
              │     :5432       │
              └─────────────────┘
```

## DNS настройки (Timeweb Cloud)

Все DNS записи управляются в Timeweb Cloud для домена `portalchina.ru`.

### A записи

**Production:**
```
app.portalchina.ru         A    185.104.112.60
*.app.portalchina.ru       A    185.104.112.60
```

**Development:**
```
app-dev.portalchina.ru     A    87.249.50.186
*.app-dev.portalchina.ru   A    87.249.50.186
```

### TXT записи (SPF для email)

```
app.portalchina.ru         TXT  v=spf1 include:_spf.timeweb.ru ~all
app-dev.portalchina.ru     TXT  v=spf1 include:_spf.timeweb.ru ~all
```

### MX записи (для Resend bounce handling)

```
send.app.portalchina.ru     MX   10 feedback-smtp.us-east-1.amazonses.com
send.app-dev.portalchina.ru MX   10 feedback-smtp.us-east-1.amazonses.com
```

### DKIM (для Resend)

```
resend._domainkey.app.portalchina.ru TXT p=MIGfMA0GCSqGSIb3D...
```

## Caddy — кастомный образ с DNS-плагином

Caddy собирается из кастомного Docker-образа с модулем `caddy-dns/timeweb` для поддержки wildcard-сертификатов через DNS-challenge (Timeweb Cloud API).

**Файлы:**
- `deployment/caddy/Dockerfile` — сборка Caddy с модулем `github.com/caddy-dns/timeweb`
- `deployment/caddy/docker-compose.caddy.prod.yml` — `build: .` + `image: china-student-portal-caddy:custom`

**Сборка:**
```bash
cd deployment/caddy
docker compose -f docker-compose.caddy.prod.yml build caddy
```

**Зависимости:**
- Переменная `TIMEWEB_API_TOKEN` — API-токен Timeweb Cloud для DNS-challenge (добавляется в `.env`)

---

## SSL сертификаты

### RSA-4096 (совместимость с ТСПУ)

Все сертификаты выпускаются с `key_type rsa4096` вместо ECDSA для лучшей совместимости с российским DPI-оборудованием (ТСПУ). Цепочка: **Let's Encrypt R12 (RSA)**.

Caddy использует сниппет:
```
(tls_compat) {
    tls {
        key_type rsa4096
    }
}
```

### Автоматическое получение (Let's Encrypt)

1. При первом запуске Caddy проверяет домены
2. Если сертификата нет — запрашивает у Let's Encrypt
3. Сертификаты хранятся в volume `caddy-data`
4. Автоматическое обновление за 30 дней до истечения

### Wildcard-сертификат (`*.app.portalchina.ru`)

Для wildcard-сертификата используется **DNS-challenge** через Timeweb Cloud API (модуль `caddy-dns/timeweb`). Это позволяет:
- Получить единый сертификат на `*.app.portalchina.ru`
- Обеспечить редирект с любых ошибочных поддоменов (например `app.app.portalchina.ru`) на основной `app.portalchina.ru`

```
*.{$APP_HOSTNAME} {
    tls {
        dns timeweb {
            api_token {$TIMEWEB_API_TOKEN}
        }
        key_type rsa4096
    }
    redir https://{$APP_HOSTNAME}{uri} permanent
}
```

DNS-записи `*.app.portalchina.ru` и `*.app-dev.portalchina.ru` позволяют добавлять новые поддомены без дополнительной настройки DNS.

---

## Access-логирование

Caddy пишет JSON access-логи в `/data/access.log` (внутри volume `caddy-data`).

**Параметры:**
- Формат: JSON (IP, User-Agent, TLS-версия, статус-код, длительность)
- Ротация: 50 MiB на файл, хранить 5 файлов
- Уровень: INFO

Сниппет:
```
(access_log) {
    log {
        output file /data/access.log {
            roll_size 50MiB
            roll_keep 5
        }
        format json
        level INFO
    }
}
```

Каждый site-block импортирует `import access_log`.

---

## Prometheus-метрики из Caddy

Caddy экспортирует метрики на endpoint `:2019/metrics` (включено через `servers { metrics }` в глобальном блоке Caddyfile).

Scrape-job в `deployment/monitoring/prometheus.yml`:
```yaml
- job_name: 'caddy'
  static_configs:
    - targets: ['host.docker.internal:2019']
```

---

### Конфигурация Caddy (Production Caddyfile)

Полный файл: `deployment/caddy/Caddyfile.prod`

Основные site-блоки:
- `{$APP_HOSTNAME}` — фронтенд (статика из /srv) + проксирование Supabase endpoints
- `{$SUPABASE_HOSTNAME}` — Kong API Gateway с поддержкой WebSocket
- `{$GRAFANA_HOSTNAME}` — Grafana
- `{$POSTGRESUS_HOSTNAME}` — Postgresus (бэкапы UI)
- `*.{$APP_HOSTNAME}` — wildcard catch-all → редирект на основной домен

## Docker Networks

### supabase_default

Основная сеть для Supabase контейнеров:
- db, kong, auth, rest, storage, functions, realtime, studio, meta, analytics, imgproxy, vector, pooler
- postgresus (для доступа к БД)

### deployment_default

Сеть для app, caddy, monitoring:
- Caddy
- Grafana
- Prometheus
- Node Exporter
- cAdvisor

## Firewall (UFW)

Рекомендуемая конфигурация:

```bash
# Разрешить SSH
sudo ufw allow 22/tcp

# Разрешить HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Включить firewall
sudo ufw enable

# Проверить статус
sudo ufw status
```