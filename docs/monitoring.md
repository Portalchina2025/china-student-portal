# Система мониторинга и логирования

Полное руководство по системе мониторинга China Student Portal.

## Содержание

- [Архитектура](#архитектура)
- [Error Logging System](#error-logging-system)
- [GlitchTip (Error Tracking)](#glitchtip-error-tracking)
- [Grafana Dashboards](#grafana-dashboards)
- [Быстрая диагностика](#быстрая-диагностика)
- [Профилирование производительности](#профилирование-производительности)
- [Команды и утилиты](#команды-и-утилиты)

---

## Архитектура

Система мониторинга состоит из 4 уровней:

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend Application                  │
│  ErrorBoundary → Logger → error_logs (DB) + Sentry      │
└─────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│              Error Tracking & Aggregation                │
│  GlitchTip (Sentry-compatible) + PostgreSQL              │
└─────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│              Metrics Collection & Storage                │
│  Prometheus + Node Exporter + cAdvisor                   │
└─────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│                   Visualization Layer                    │
│  Grafana: System metrics + Container stats + App errors  │
└─────────────────────────────────────────────────────────┘
```

### Компоненты

| Компонент | Назначение | Порт | URL |
|-----------|-----------|------|-----|
| **ErrorBoundary** | Ловит React ошибки | - | - |
| **Logger** | Унифицированное логирование | - | - |
| **error_logs (DB)** | Хранилище логов приложения | - | - |
| **GlitchTip** | Error tracking (self-hosted Sentry) | 8090 | https://glitchtip.app-dev.portalchina.ru |
| **Prometheus** | Сбор метрик | 9090 | http://localhost:9090 |
| **Node Exporter** | Системные метрики | 9100 | - |
| **cAdvisor** | Метрики контейнеров | 8081 | - |
| **Grafana** | Визуализация | 3000 | https://grafana.app-dev.portalchina.ru |

---

## Error Logging System

### 1. Таблица error_logs

**Миграция**: `deployment/supabase/migrations/00021_error_logs.sql`

**Схема таблицы:**

```sql
CREATE TABLE error_logs (
  id UUID PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- Контекст
  user_id UUID REFERENCES auth.users(id),
  session_id TEXT,

  -- Ошибка
  error_level TEXT CHECK (error_level IN ('info', 'warning', 'error', 'critical')),
  error_message TEXT NOT NULL,
  error_stack TEXT,
  error_type TEXT,

  -- Источник
  source TEXT CHECK (source IN ('frontend', 'edge_function', 'api')),
  url TEXT,
  component_name TEXT,

  -- Техническая информация
  browser_info JSONB,
  device_info JSONB,
  additional_data JSONB
);
```

**RLS политики:**
- Админы видят все ошибки
- Пользователи видят только свои
- Все могут создавать логи (включая анонимных)
- Автоочистка: ошибки старше 30 дней удаляются

**Просмотр логов:**

```bash
source .env && psql "$SUPABASE_DB_URL" -c "
SELECT
  created_at,
  error_level,
  error_message,
  component_name,
  url
FROM error_logs
ORDER BY created_at DESC
LIMIT 20;
"
```

**Статистика по уровням:**

```bash
source .env && psql "$SUPABASE_DB_URL" -c "
SELECT
  error_level,
  COUNT(*) as count,
  COUNT(DISTINCT user_id) as unique_users
FROM error_logs
WHERE created_at >= NOW() - INTERVAL '24 hours'
GROUP BY error_level;
"
```

### 2. Logger Utility

**Файл**: `src/lib/logger.ts`

**Singleton instance** с автоматическим сбором контекста.

**Методы:**

```typescript
import { logger } from '@/lib/logger';

// Info - только консоль (не сохраняется в БД)
logger.info('User logged in', {
  componentName: 'Login',
  additionalData: { username: 'john' }
});

// Warning - консоль + БД
logger.warning('API slow response', {
  componentName: 'Dashboard',
  additionalData: { responseTime: 5000 }
});

// Error - консоль + БД + Sentry
logger.error('Failed to load data', error, {
  componentName: 'DataTable',
  additionalData: { userId: '123' }
});

// Critical - консоль + БД + Sentry
logger.critical('App crashed', error);
```

**Что собирается автоматически:**
- User ID (из Supabase auth)
- Session ID (уникальный для каждой сессии)
- URL текущей страницы
- Browser info (user agent, language, platform)
- Device info (screen size, window size, device pixel ratio)

**Интеграция с Sentry:**
Logger автоматически отправляет ошибки уровня `error` и `critical` в Sentry/GlitchTip (когда установлен `@sentry/react`).

### 3. ErrorBoundary Component

**Файл**: `src/components/ErrorBoundary.tsx`

React Error Boundary - ловит все ошибки рендеринга в дереве компонентов.

**Возможности:**
- Автоматическое логирование через `logger.reactError()`
- Красивый fallback UI с кнопками восстановления
- Отображение stack trace в dev режиме
- Кнопки "Перезагрузить" и "На главную"

**Интеграция** (`src/App.tsx`):

```typescript
const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      {/* Остальное приложение */}
    </QueryClientProvider>
  </ErrorBoundary>
);
```

**Кастомный fallback:**

```typescript
<ErrorBoundary fallback={<CustomErrorPage />}>
  <MyComponent />
</ErrorBoundary>
```

---

## GlitchTip (Error Tracking)

**GlitchTip** - open source альтернатива Sentry, полностью совместимая с Sentry SDK.

### Deployment

**Папка**: `deployment/sentry/`

**Контейнеры:**

```bash
docker ps --filter name=glitchtip

# Результат:
# glitchtip-web     - Django web server (порт 8090)
# glitchtip-worker  - Celery worker (обработка задач)
# glitchtip-beat    - Celery beat (периодические задачи)
# glitchtip-redis   - Redis (очереди)
```

**Конфигурация:**

```yaml
# deployment/sentry/docker-compose.sentry.yml

services:
  web:
    image: glitchtip/glitchtip:latest
    ports:
      - "8090:8000"
    environment:
      DATABASE_URL: postgresql://postgres:...@supabase-db:5432/postgres
      REDIS_URL: redis://redis:6379
      GLITCHTIP_DOMAIN: https://glitchtip.app-dev.portalchina.ru
```

### Управление

**Запуск:**

```bash
cd deployment/sentry
docker compose -f docker-compose.sentry.yml up -d
```

**Остановка:**

```bash
docker compose -f docker-compose.sentry.yml down
```

**Просмотр логов:**

```bash
docker logs glitchtip-web --tail 50
docker logs glitchtip-worker --tail 50
```

**Перезапуск:**

```bash
docker compose -f docker-compose.sentry.yml restart
```

### Создание первого админа

```bash
docker exec -it glitchtip-web ./manage.py createsuperuser
# Email: admin@portalchina.ru
# Password: <ваш пароль>
```

### Получение DSN

1. Зайти в https://glitchtip.app-dev.portalchina.ru
2. Login с созданным админом
3. Создать Organization
4. Создать Project
5. Скопировать DSN из настроек проекта

### Интеграция с приложением

**1. Установить Sentry SDK:**

```bash
npm install --save @sentry/react
```

**2. Добавить DSN в `.env`:**

```bash
VITE_SENTRY_DSN=https://<key>@glitchtip.app-dev.portalchina.ru/<project-id>
```

**3. Раскомментировать код в `src/lib/sentry.ts`:**

```typescript
import * as Sentry from '@sentry/react';

export function initSentry() {
  if (import.meta.env.PROD) {
    Sentry.init({
      dsn: import.meta.env.VITE_SENTRY_DSN,
      environment: import.meta.env.MODE,
      integrations: [
        Sentry.browserTracingIntegration(),
        Sentry.replayIntegration(),
      ],
      tracesSampleRate: 0.1,
      replaysSessionSampleRate: 0.1,
      replaysOnErrorSampleRate: 1.0,
    });
  }
}
```

**4. Перезапустить приложение:**

```bash
docker restart china-student-portal
```

---

## Grafana Dashboards

### Доступ

**URL**: https://grafana.app-dev.portalchina.ru

**Логин:**
- Username: `admin`
- Password: из `.env` переменной `GRAFANA_ADMIN_PASSWORD`

### Доступные Dashboards

#### 1. Node Exporter Full

**Метрики**: Системные метрики хоста

- CPU usage, load average
- Memory usage, swap
- Disk I/O, space usage
- Network traffic
- System uptime

#### 2. cAdvisor

**Метрики**: Метрики Docker контейнеров

- CPU usage per container
- Memory usage per container
- Network I/O per container
- Disk I/O per container

#### 3. Application Errors

**Метрики**: Ошибки приложения из БД

**Панели:**
1. **Errors by Level (Pie Chart)** - распределение ошибок по уровням за 24ч
2. **Errors Over Time (Time Series)** - график ошибок во времени
3. **Recent Errors (Table)** - последние 50 ошибок с деталями

**SQL запросы:**

```sql
-- Errors by Level
SELECT error_level as "Error Level", COUNT(*) as "Count"
FROM error_logs
WHERE created_at >= NOW() - INTERVAL '24 hours'
GROUP BY error_level;

-- Errors Over Time
SELECT created_at as time, COUNT(*) as value, error_level as metric
FROM error_logs
WHERE created_at >= NOW() - INTERVAL '24 hours'
GROUP BY time, error_level
ORDER BY time;

-- Recent Errors
SELECT
  created_at as "Time",
  error_level as "Level",
  error_message as "Message",
  component_name as "Component",
  url as "URL"
FROM error_logs
ORDER BY created_at DESC
LIMIT 50;
```

### Добавление нового Dashboard

**Через provisioning:**

1. Создать JSON файл в `deployment/monitoring/dashboards/my-dashboard.json`
2. Grafana автоматически подхватит через 10 секунд

**Через UI:**

1. Зайти в Grafana
2. Create → Dashboard
3. Add panel
4. Выбрать datasource (Prometheus или PostgreSQL)
5. Написать запрос
6. Save dashboard

---

## Быстрая диагностика

### Сценарий 1: Приложение не открывается

**1. Проверить статус контейнеров:**

```bash
docker ps --filter name=china-campus
```

**2. Проверить логи приложения:**

```bash
docker logs china-student-portal --tail 100
```

**3. Проверить Caddy:**

```bash
docker logs china-campus-caddy --tail 50
```

**4. Проверить последние ошибки в БД:**

```bash
source .env && psql "$SUPABASE_DB_URL" -c "
SELECT created_at, error_message, component_name
FROM error_logs
WHERE created_at >= NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC
LIMIT 10;
"
```

### Сценарий 2: Медленная работа

**1. Проверить системные метрики в Grafana:**
- Node Exporter Full dashboard
- Смотреть CPU, Memory, Disk I/O

**2. Проверить метрики контейнеров:**
- cAdvisor dashboard
- Найти контейнер с высоким CPU/Memory

**3. Проверить логи медленного контейнера:**

```bash
docker logs <container-name> --tail 100
```

**4. Проверить количество ошибок:**

```bash
source .env && psql "$SUPABASE_DB_URL" -c "
SELECT COUNT(*)
FROM error_logs
WHERE created_at >= NOW() - INTERVAL '1 hour';
"
```

### Сценарий 3: Пользователь сообщил об ошибке

**1. Найти ошибки пользователя по email:**

```bash
source .env && psql "$SUPABASE_DB_URL" -c "
SELECT e.created_at, e.error_message, e.component_name, e.url
FROM error_logs e
JOIN auth.users u ON e.user_id = u.id
WHERE u.email = 'user@example.com'
ORDER BY e.created_at DESC
LIMIT 20;
"
```

**2. Посмотреть детали ошибки:**

```bash
source .env && psql "$SUPABASE_DB_URL" -c "
SELECT * FROM error_logs WHERE id = '<error-id>';
"
```

**3. Проверить в GlitchTip:**
- Зайти в https://glitchtip.app-dev.portalchina.ru
- Найти issue по времени или сообщению
- Посмотреть stack trace и breadcrumbs

---

## Профилирование производительности

### System Level (Node Exporter)

**Метрики:**
- CPU usage: `100 - (avg(irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)`
- Memory usage: `(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100`
- Disk usage: `(node_filesystem_size_bytes - node_filesystem_avail_bytes) / node_filesystem_size_bytes * 100`

**Где смотреть**: Grafana → Node Exporter Full dashboard

### Container Level (cAdvisor)

**Метрики:**
- CPU per container: `rate(container_cpu_usage_seconds_total[1m]) * 100`
- Memory per container: `container_memory_usage_bytes`
- Network I/O: `rate(container_network_receive_bytes_total[1m])`

**Где смотреть**: Grafana → cAdvisor dashboard

### Application Level

**Метрики из error_logs:**

```sql
-- Частота ошибок по компонентам
SELECT
  component_name,
  COUNT(*) as error_count,
  COUNT(DISTINCT user_id) as affected_users
FROM error_logs
WHERE created_at >= NOW() - INTERVAL '24 hours'
  AND error_level IN ('error', 'critical')
GROUP BY component_name
ORDER BY error_count DESC;

-- Самые проблемные страницы
SELECT
  url,
  COUNT(*) as error_count
FROM error_logs
WHERE created_at >= NOW() - INTERVAL '24 hours'
GROUP BY url
ORDER BY error_count DESC
LIMIT 10;
```

**Где смотреть**: Grafana → Application Errors dashboard

---

## Команды и утилиты

### Docker

**Все мониторинг контейнеры:**

```bash
docker ps --filter name="prometheus|grafana|glitchtip|node-exporter|cadvisor|postgresus"
```

**Перезапуск мониторинга:**

```bash
cd deployment/monitoring
docker compose -f docker-compose.monitoring.yml restart
```

**Перезапуск GlitchTip:**

```bash
cd deployment/sentry
docker compose -f docker-compose.sentry.yml restart
```

### База данных

**Подключение к БД:**

```bash
source .env && psql "$SUPABASE_DB_URL"
```

**Топ 10 ошибок за сегодня:**

```bash
source .env && psql "$SUPABASE_DB_URL" -c "
SELECT error_message, COUNT(*) as count
FROM error_logs
WHERE created_at >= CURRENT_DATE
GROUP BY error_message
ORDER BY count DESC
LIMIT 10;
"
```

**Очистка старых логов:**

```bash
source .env && psql "$SUPABASE_DB_URL" -c "
DELETE FROM error_logs WHERE created_at < NOW() - INTERVAL '30 days';
"
```

**Статистика по источникам:**

```bash
source .env && psql "$SUPABASE_DB_URL" -c "
SELECT source, error_level, COUNT(*) as count
FROM error_logs
WHERE created_at >= NOW() - INTERVAL '24 hours'
GROUP BY source, error_level
ORDER BY source, count DESC;
"
```

### Prometheus

**Проверка таргетов:**

```bash
curl http://localhost:9090/api/v1/targets | jq '.data.activeTargets[] | {job: .labels.job, health: .health}'
```

**Проверка метрик:**

```bash
curl http://localhost:9090/api/v1/query?query=up | jq
```

### Grafana

**Перезагрузка dashboards:**

```bash
docker restart grafana
```

**Проверка datasources:**

```bash
curl -u admin:<password> http://localhost:3000/api/datasources
```

---

## Troubleshooting

### GlitchTip не подключается к БД

**Проблема**: `password authentication failed for user "postgres"`

**Решение**:

1. Проверить `.env` в `deployment/sentry/.env`
2. Убедиться что username = `postgres` (не `postgres.ce82acb0-...`)
3. Перезапустить GlitchTip

```bash
cd deployment/sentry
docker compose -f docker-compose.sentry.yml restart
```

### Grafana не видит PostgreSQL datasource

**Проблема**: `connection refused` при тестировании datasource

**Решение**:

1. Проверить что Grafana подключена к сети `supabase_default`

```bash
docker inspect grafana | grep -A 10 Networks
```

2. Если нет - добавить в `docker-compose.monitoring.yml`:

```yaml
grafana:
  networks:
    - default
    - supabase_default
```

3. Перезапустить Grafana

### error_logs таблица не создана

**Проблема**: Миграция не применилась

**Решение**:

```bash
cd /root/workdir/china-student-portal
source .env && psql "$SUPABASE_DB_URL" -f deployment/supabase/migrations/00021_error_logs.sql
```

### Logger не сохраняет в БД

**Проблема**: Ошибка RLS при вставке

**Решение**:

1. Проверить что политики созданы:

```bash
source .env && psql "$SUPABASE_DB_URL" -c "\d error_logs"
```

2. Проверить логи в консоли браузера

3. Убедиться что пользователь аутентифицирован (для user_id)

---

## Лучшие практики

### 1. Использование Logger

✅ **Правильно:**

```typescript
try {
  const data = await fetchUserData();
} catch (error) {
  logger.error('Failed to fetch user data', error, {
    componentName: 'UserProfile',
    additionalData: { userId: userId }
  });
  // Показать пользователю ошибку
}
```

❌ **Неправильно:**

```typescript
try {
  const data = await fetchUserData();
} catch (error) {
  console.error(error); // Потеряется контекст
}
```

### 2. Уровни логирования

- **info**: Информационные сообщения (user logged in, feature used)
- **warning**: Предупреждения (slow API, deprecated feature used)
- **error**: Ошибки (failed to load data, validation error)
- **critical**: Критические ошибки (app crash, data corruption)

### 3. ErrorBoundary

✅ Оборачивать весь App в один ErrorBoundary на верхнем уровне

✅ Можно добавить дополнительные ErrorBoundary для критичных секций

❌ Не ловить ошибки в асинхронном коде (используйте try/catch + logger)

### 4. Мониторинг в production

- Проверять Grafana dashboards минимум раз в день
- Настроить алерты в Prometheus для критических метрик
- Регулярно проверять GlitchTip на новые issues
- Очищать старые логи (автоматически через 30 дней)

---

## Дополнительные ресурсы

- [GlitchTip Documentation](https://glitchtip.com/documentation)
- [Sentry React SDK](https://docs.sentry.io/platforms/javascript/guides/react/)
- [Grafana Documentation](https://grafana.com/docs/)
- [Prometheus Query Examples](https://prometheus.io/docs/prometheus/latest/querying/examples/)
