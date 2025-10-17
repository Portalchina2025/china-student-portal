# Deployment

Модульная структура для деплоя всех сервисов проекта.

## Структура

```
deployment/
├── docker-compose.yml          # Главный файл, подключает все модули
├── app/                        # Frontend приложение
│   ├── Dockerfile
│   └── docker-compose.app.yml
├── caddy/                      # Reverse proxy + SSL
│   ├── Caddyfile
│   └── docker-compose.caddy.yml
├── monitoring/                 # Мониторинг (Prometheus, Grafana, etc)
│   ├── prometheus.yml
│   ├── docker-compose.monitoring.yml
│   └── grafana/
│       └── provisioning/
└── supabase/                   # Supabase (управляется через CLI)
    ├── config.toml
    ├── migrations/
    ├── functions/
    └── backup/
```

## Использование

### Запуск всех сервисов

```bash
cd deployment
docker compose up -d
```

### Запуск отдельных сервисов

```bash
# Только Caddy
docker compose up -d caddy

# Только мониторинг
docker compose up -d prometheus grafana node-exporter cadvisor

# Только приложение
docker compose up -d app
```

### Просмотр логов

```bash
docker compose logs -f caddy
docker compose logs -f app
docker compose logs -f grafana
```

### Остановка

```bash
docker compose stop
docker compose down  # Удалит контейнеры, но сохранит volumes
```

## Сервисы

### App (порт 8080)
- Vite dev server с hot reload
- React приложение
- Доступ: http://localhost:8080 или https://${APP_HOSTNAME}

### Caddy (порты 80, 443)
- Reverse proxy для всех сервисов
- Автоматические SSL сертификаты от Let's Encrypt
- Конфиг: `caddy/Caddyfile`

### Supabase (порт 54321)
- Управляется через `supabase start/stop`
- API доступен через https://${SUPABASE_HOSTNAME}
- Studio: http://localhost:54323
- DB: localhost:54322

### Monitoring

- **Prometheus** (9090) - сбор метрик
- **Grafana** (3000) - визуализация, доступ: https://${GRAFANA_HOSTNAME}
- **Node Exporter** (9100) - метрики системы
- **cAdvisor** (8081) - метрики Docker контейнеров
- **Postgresus** (4005) - UI для бэкапов PostgreSQL

## Переменные окружения

**Важно!** `.env` должен быть в **корне проекта** (не в deployment/).

Создан **симлинк** `deployment/.env` → `../.env` чтобы Docker Compose видел переменные.

Скопируйте `.env.example` и заполните значения:

```bash
cp deployment/.env.example ../.env
# Отредактируйте ../.env
```

Пример `.env` в корне проекта:

```env
# Hostnames
APP_HOSTNAME=app-dev.portalchina.ru
SUPABASE_HOSTNAME=supabase.app-dev.portalchina.ru
GRAFANA_HOSTNAME=grafana.app-dev.portalchina.ru
POSTGRESUS_HOSTNAME=postgresus.app-dev.portalchina.ru

# SSL
LETSENCRYPT_EMAIL=tech@portalchina.ru

# Supabase
VITE_SUPABASE_URL=https://${SUPABASE_HOSTNAME}
VITE_SUPABASE_ANON_KEY=...

# Grafana
GRAFANA_ADMIN_PASSWORD=your_secure_password
```

## Volumes

Данные хранятся в именованных volumes:

- `caddy-data` - SSL сертификаты
- `caddy-config` - конфиг Caddy
- `prometheus-data` - метрики Prometheus
- `grafana-data` - дашборды и настройки Grafana
- `postgresus-data` - бэкапы PostgreSQL

## Добавление нового сервиса

1. Создайте папку `deployment/your-service/`
2. Создайте `docker-compose.your-service.yml`
3. Добавьте в `deployment/docker-compose.yml`:
   ```yaml
   include:
     - your-service/docker-compose.your-service.yml
   ```
4. При необходимости добавьте в `caddy/Caddyfile`:
   ```
   {$YOUR_SERVICE_HOSTNAME} {
       reverse_proxy localhost:PORT
   }
   ```
