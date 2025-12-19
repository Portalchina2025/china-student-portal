# Окружения

## Два окружения

| | Production | Development |
|--|------------|-------------|
| **Сервер** | china-students-portal-prod | china-students-portal-dev |
| **IP** | 185.104.112.60 | 87.249.50.186 |
| **Характеристики** | 4 CPU, 8 GB RAM, 50 GB NVMe | 4 CPU, 8 GB RAM, 50 GB NVMe |
| **Провайдер** | Timeweb Cloud | Timeweb Cloud |
| **Путь проекта** | `/root/workdir/china-student-portal` | `/root/workdir/china-campus-guide` |

### Домены Production

| Сервис | Домен |
|--------|-------|
| Frontend | `app.portalchina.ru` |
| Supabase API | `api.app.portalchina.ru` |
| Grafana | `grafana.app.portalchina.ru` |
| Postgresus | `postgresus.app.portalchina.ru` |

### Домены Development

| Сервис | Домен |
|--------|-------|
| Frontend | `app-dev.portalchina.ru` |
| Supabase API | `supabase.app-dev.portalchina.ru` |
| Grafana | `grafana.app-dev.portalchina.ru` |
| Postgresus | `postgresus.app-dev.portalchina.ru` |

---

## SSH доступ

```bash
# Production
ssh root@185.104.112.60
cd /root/workdir/china-student-portal

# Development
ssh root@87.249.50.186
cd /root/workdir/china-campus-guide
```

---

## Внешние сервисы

### Timeweb Cloud

Всё хостится в [Timeweb Cloud](https://timeweb.cloud/):
- 2 VPS сервера (prod + dev)
- S3 хранилище (2 bucket-а)
- DNS записи для `portalchina.ru`

**S3 Buckets:**
| Окружение | Bucket |
|-----------|--------|
| Production | `68aeef5d-china-students-portal-prod` |
| Development | `68aeef5d-china-students-portal-dev` |

**Endpoint:** `https://s3.twcstorage.ru`, Region: `ru-1`

### Resend

Email-уведомления через [Resend](https://resend.com/).

**Аккаунт:** portalchina (Pro)

| Окружение | Email отправителя |
|-----------|-------------------|
| Production | `noreply@app.portalchina.ru` |
| Development | `no-reply@app-dev.portalchina.ru` |

---

## Конфигурация .env

### Структура файлов

```
project/
├── .env                          # Основной (frontend, Caddy)
└── deployment/
    ├── .env → ../.env            # Симлинк
    └── supabase/
        └── .env                  # Supabase Docker
```

### Генерация

При развёртывании нового сервера:

```bash
bash scripts/setup-env.sh
```

Скрипт интерактивно запросит все параметры и сгенерирует оба `.env` файла.
