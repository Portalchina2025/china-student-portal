# 04-functions — Edge Functions

Edge Functions — серверная логика на Deno, выполняемая в контейнере Supabase.

## Содержание

1. **[Обзор функций](overview.md)** — список всех функций и их назначение

## Зачем нужны Edge Functions

1. **Безопасность** — операции, требующие `SERVICE_ROLE_KEY`
2. **Атомарность** — несколько действий в одной транзакции
3. **Бизнес-логика** — валидация, генерация паролей
4. **Интеграции** — отправка email через Resend

## Расположение

```
deployment/supabase/volumes/functions/
├── main/                    # Роутер (обязательный)
│   └── index.ts
├── create-student/          # Создание студента
│   └── index.ts
├── create-admin/            # Создание админа
│   └── index.ts
├── create-first-admin/      # Первый админ
│   └── index.ts
├── delete-student/          # Удаление студента
│   └── index.ts
├── delete-admin/            # Удаление админа
│   └── index.ts
├── update-student-email/    # Изменение email
│   └── index.ts
├── reset-password/          # Сброс пароля
│   └── index.ts
├── send-notification/       # Отправка уведомления
│   └── index.ts
└── hello/                   # Тестовая функция
    └── index.ts
```

## Быстрые команды

```bash
# Перезапуск после изменений
cd deployment/supabase
docker compose restart functions

# Логи
docker logs -f supabase-edge-functions

# Тест функции (prod)
curl https://api.app.portalchina.ru/functions/v1/hello

# Тест функции (dev)
curl https://supabase.app-dev.portalchina.ru/functions/v1/hello

# Проверить env переменные
docker exec supabase-edge-functions env | grep -E "RESEND|APP_URL"
```

## Деплой функций

В self-hosted Supabase **нельзя использовать `supabase functions deploy`**.

Функции деплоятся через Docker volume:

1. Редактировать файл в `deployment/supabase/volumes/functions/`
2. Перезапустить контейнер:
   ```bash
   cd deployment/supabase
   docker compose restart functions
   ```

---

→ Смотрите [Обзор функций](overview.md)

