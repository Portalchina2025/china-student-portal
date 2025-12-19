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
              │       CADDY         │
              │    (порты 80, 443)  │
              │   Автоматический    │
              │   SSL через         │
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

## SSL сертификаты

### Автоматическое получение (Caddy)

Caddy автоматически получает SSL сертификаты от Let's Encrypt:

1. При первом запуске Caddy проверяет домены
2. Если сертификата нет — запрашивает у Let's Encrypt
3. Сертификаты хранятся в volume `caddy-data`
4. Автоматическое обновление за 30 дней до истечения

### Конфигурация Caddy

**Production Caddyfile:**
```
app.portalchina.ru {
    # Supabase endpoints (API + Auth + Functions)
    handle /auth/* {
        reverse_proxy localhost:8000
    }
    handle /functions/* {
        reverse_proxy localhost:8000
    }
    handle /rest/* {
        reverse_proxy localhost:8000
    }
    handle /storage/* {
        reverse_proxy localhost:8000
    }
    
    # Frontend - статика из /srv
    handle {
        root * /srv
        encode gzip zstd
        try_files {path} /index.html
        file_server
    }
}

api.app.portalchina.ru {
    reverse_proxy localhost:8000 {
        header_up Upgrade {http.request.header.Upgrade}
        header_up Connection {http.request.header.Connection}
    }
}

grafana.app.portalchina.ru {
    reverse_proxy grafana:3000
}

postgresus.app.portalchina.ru {
    reverse_proxy postgresus:4005
}
```

### Wildcard SSL

Используются wildcard записи `*.app.portalchina.ru` и `*.app-dev.portalchina.ru`, что позволяет добавлять новые поддомены без дополнительной настройки DNS.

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