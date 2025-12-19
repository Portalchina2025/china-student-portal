# 03-database — База данных

Этот раздел описывает структуру базы данных, таблицы, связи и политики безопасности.

## Содержание

1. **[Схема БД](schema.md)** — ER-диаграмма и общая структура
2. **[Таблицы](tables.md)** — все таблицы с описанием полей
3. **[RLS политики](rls-policies.md)** — контроль доступа к данным
4. **[Миграции](migrations.md)** — как изменять структуру БД

## Обзор

- **СУБД:** PostgreSQL 15 (через Supabase)
- **Таблицы:** 18 таблиц
- **Миграции:** 23 SQL файла
- **Безопасность:** Row Level Security (RLS)

## Быстрые команды

```bash
# Подключиться к БД
source .env && psql "$SUPABASE_DB_URL"

# Применить миграции
bash scripts/apply-migrations.sh

# Дамп схемы
source .env && pg_dump "$SUPABASE_DB_URL" --schema-only

# Открыть Supabase Studio
open http://localhost:3000
```

## Доступ к БД

| Способ | URL | Назначение |
|--------|-----|------------|
| psql | `$SUPABASE_DB_URL` | CLI доступ |
| Supabase Studio | http://localhost:3000 | GUI (только локально) |
| PostgREST API | https://api.app.portalchina.ru/rest/v1/ | REST API |

---

→ Начните со [Схемы БД](schema.md)

