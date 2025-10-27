# China Student Portal

Веб-портал для сопровождения абитуриентов при поступлении в университеты Китая.

## 📋 О проекте

China Student Portal - система управления заявками студентов в китайские университеты с функциями:
- Управление профилями студентов
- Подача и отслеживание заявок в университеты
- Оформление виз и общежития
- Управление документами (S3 storage)
- Email уведомления
- Административная панель

## 🚀 Быстрый старт

### Для production деплоя

**⚡ [Quick Start (3 команды)](QUICKSTART.md)** - развёртывание за 15 минут

```bash
# 1. Подготовь систему
sudo bash scripts/setup-system.sh

# 2. Настрой окружение (создаст .env автоматически)
bash scripts/setup-env.sh

# 3. Запусти деплой
bash scripts/deploy-production.sh
```

**📖 Документация:**
- [QUICKSTART.md](QUICKSTART.md) - быстрое развёртывание (15 минут)
- [DEPLOYMENT.md](DEPLOYMENT.md) - полное руководство с деталями

---

### Для разработки

```bash
# 1. Установи зависимости
npm install

# 2. Настрой .env (скопируй из .env.production.example)
cp .env.production.example .env

# 3. Запусти Supabase
cd deployment/supabase && docker compose up -d

# 4. Примени миграции
bash scripts/apply-migrations.sh

# 5. Запусти dev сервер
npm run dev
```

Приложение откроется на http://localhost:8080

---

## 📁 Структура проекта

```
china-student-portal/
├── src/                        # Исходный код приложения
│   ├── components/            # React компоненты
│   ├── pages/                 # Страницы (студент + админ)
│   ├── hooks/                 # React hooks
│   ├── shared/                # Общие модули (FSD структура)
│   └── integrations/          # Интеграции (Supabase)
│
├── deployment/                # Docker Compose конфигурация
│   ├── app/                   # Frontend контейнер
│   ├── supabase/              # Supabase stack (13 контейнеров)
│   ├── caddy/                 # Reverse proxy + SSL
│   └── monitoring/            # Prometheus + Grafana
│
├── supabase/                  # Supabase конфигурация
│   ├── migrations/            # SQL миграции (21 файл)
│   └── functions/             # Edge Functions (Deno)
│
├── scripts/                   # Автоматизация деплоя
│   ├── setup-system.sh       # Установка зависимостей
│   ├── generate-secrets.sh   # Генерация секретов
│   ├── apply-migrations.sh   # Применение миграций
│   └── deploy-production.sh  # Полный деплой
│
├── docs/                      # Документация
│   ├── supabase.md           # Supabase гайд
│   ├── infra.md              # Инфраструктура
│   └── CHEATSHEET.md         # Быстрые команды
│
├── .project/                  # Project management
│   ├── management/           # Состояние проекта, бэклог
│   └── rules/                # Правила разработки
│
├── CLAUDE.md                  # Инструкции для AI ассистента
├── DEPLOYMENT.md              # Руководство по деплою
└── README.md                  # Этот файл
```

---

## 🛠 Технологический стек

### Frontend
- **React 18** + TypeScript
- **Vite** - сборка и dev server
- **shadcn/ui** - UI компоненты (Tailwind CSS)
- **TanStack Query** - data fetching и кэширование
- **React Router** - маршрутизация

### Backend
- **Supabase** (self-hosted)
  - PostgreSQL - база данных
  - PostgREST - автоматический REST API
  - GoTrue - аутентификация
  - Storage API - файлы (S3 backend)
  - Edge Functions - serverless (Deno)
  - Realtime - websockets

### Infrastructure
- **Docker Compose** - оркестрация контейнеров
- **Caddy** - reverse proxy + Let's Encrypt SSL
- **Prometheus + Grafana** - мониторинг
- **S3 (Timeweb.cloud)** - file storage

---

## 📚 Документация

### Основная
- 📖 [Deployment Guide](DEPLOYMENT.md) - полное руководство по деплою
- 🔧 [Scripts README](scripts/README.md) - детали по скриптам
- 🗄️ [Supabase Guide](docs/supabase.md) - работа с Supabase
- 🐳 [Infrastructure](docs/infra.md) - Docker и контейнеры
- ⚡ [Cheatsheet](docs/CHEATSHEET.md) - частые команды

### Project Management
- 📊 [Project State](.project/management/01-PROJECT-STATE.md) - текущее состояние
- 📋 [Backlog](.project/management/02-BACKLOG.md) - задачи
- 🎯 [Current Sprint](.project/management/04-CURRENT_SPRINT.md) - текущий спринт

---

## 🔐 Безопасность

### Production секреты

⚠️ **НИКОГДА** не коммить в git:
- `.env` - production credentials
- `secrets.txt` - вывод generate-secrets.sh
- `backup-*.sql` - дампы базы

### Генерация секретов

```bash
bash scripts/setup-env.sh
```

Генерирует:
- JWT_SECRET (64 байта)
- ANON_KEY, SERVICE_ROLE_KEY (JWT токены)
- POSTGRES_PASSWORD
- DASHBOARD_PASSWORD
- FIRST_ADMIN_PASSWORD

---

## 🧪 Разработка

### Доступные команды

```bash
npm run dev           # Dev server (http://localhost:8080)
npm run build         # Production build
npm run build:dev     # Development build
npm run preview       # Preview production build
npm run lint          # ESLint проверка
```

### База данных

```bash
# Запуск Supabase
cd deployment/supabase && docker compose up -d

# Применение миграций
bash scripts/apply-migrations.sh

# Подключение к БД
source .env && psql "$SUPABASE_DB_URL"

# Supabase Studio
open http://localhost:3000
```

### Edge Functions

```bash
# Деплой функции
cp -r deployment/supabase/functions/my-function deployment/supabase/volumes/functions/
cd deployment/supabase && docker compose restart functions

# Логи
docker compose logs -f functions
```

---

## 📊 Мониторинг

### Логи

```bash
# Приложение
cd deployment/app && docker compose logs -f

# Supabase API
cd deployment/supabase && docker compose logs -f kong

# Edge Functions
cd deployment/supabase && docker compose logs -f functions

# SSL/HTTPS
cd deployment/caddy && docker compose logs -f
```

### Статус сервисов

```bash
cd deployment && docker compose ps
```

### Grafana (если установлен)

```bash
open https://monitoring.portalchina.ru
```

---

## 🗄️ Бэкапы

### Ручной бэкап

```bash
source .env
pg_dump "$SUPABASE_DB_URL" | gzip > backup-$(date +%Y%m%d).sql.gz
```

### Автоматический (cron)

```bash
crontab -e

# Каждый день в 3:00
0 3 * * * cd /root/china-student-portal && source .env && pg_dump "$SUPABASE_DB_URL" | gzip > /backups/db-$(date +\%Y\%m\%d).sql.gz
```

---

## 🤝 Разработка

### Workflow

1. Создай feature branch от `development`
2. Коммить изменения
3. Push в remote
4. Создай PR в `development`
5. После ревью → merge в `development`
6. Периодически `development` → `main` (production)

### Commit message format

```
type: Brief description

- Detailed change 1
- Detailed change 2

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
```

Types: `feat`, `fix`, `refactor`, `style`, `chore`, `docs`

---

## 🐛 Troubleshooting

### Приложение не запускается

```bash
# Проверь логи
cd deployment/app && docker compose logs

# Пересобери контейнер
docker compose build --no-cache
docker compose up -d
```

### База данных не отвечает

```bash
cd deployment/supabase
docker compose ps db
docker compose logs db
docker compose restart db
```

### SSL не работает

```bash
# Проверь DNS
dig app.portalchina.ru

# Проверь Caddy
cd deployment/caddy && docker compose logs caddy

# Проверь firewall
sudo ufw status
```

---

## 📞 Поддержка

- GitHub Issues: https://github.com/id4-tech/china-student-portal/issues
- Email: tech@portalchina.ru

---

## 📄 Лицензия

Proprietary - все права защищены.

---

**Made with ❤️ by ID4 Tech Team**
