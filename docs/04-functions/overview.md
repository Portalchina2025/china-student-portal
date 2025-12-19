# Обзор Edge Functions

## Список функций

| Функция | Назначение | Кто вызывает |
|---------|------------|--------------|
| `create-student` | Создание студента | Админ |
| `create-admin` | Создание админа | Админ |
| `create-first-admin` | Первый админ | Скрипт |
| `delete-student` | Удаление студента | Админ |
| `delete-admin` | Удаление админа | Админ |
| `update-student-email` | Изменение email | Админ |
| `reset-password` | Сброс пароля | Пользователь |
| `send-notification` | Отправка уведомления | Система |
| `hello` | Тестовая | Любой |

---

## create-student

Создаёт нового студента с отправкой credentials на email.

### Endpoint
```
POST /functions/v1/create-student
Authorization: Bearer <admin-jwt>
```

### Request
```json
{
  "email": "student@example.com",
  "full_name": "Иван Иванов",
  "phone": "+7 900 123-45-67",
  "city": "Москва",
  "country": "Россия",
  "birth_date": "2000-01-15"
}
```

### Response
```json
{
  "success": true,
  "user_id": "uuid",
  "message": "Student created successfully"
}
```

### Что делает
1. Проверяет что вызывающий — админ
2. Создаёт пользователя в `auth.users`
3. Создаёт профиль в `profiles` с `role: student`
4. Генерирует временный пароль
5. Отправляет email с credentials через Resend

### Ошибки
- `401` — не авторизован или не админ
- `400` — email уже существует
- `500` — ошибка создания или отправки email

---

## create-admin

Создаёт нового администратора.

### Endpoint
```
POST /functions/v1/create-admin
Authorization: Bearer <admin-jwt>
```

### Request
```json
{
  "email": "admin@example.com",
  "full_name": "Админ Админов"
}
```

### Response
```json
{
  "success": true,
  "user_id": "uuid",
  "message": "Admin created successfully"
}
```

### Что делает
1. Проверяет что вызывающий — админ
2. Создаёт пользователя в `auth.users`
3. Создаёт профиль в `profiles` с `role: admin`
4. Генерирует временный пароль
5. Отправляет email с credentials

---

## create-first-admin

Создаёт первого администратора (bootstrap).

### Endpoint
```
POST /functions/v1/create-first-admin
```

### Request
```json
{
  "email": "admin@example.com",
  "password": "secure-password",
  "full_name": "First Admin"
}
```

### Особенности
- Не требует авторизации
- Работает только если нет ни одного админа в системе
- Используется через скрипт `scripts/create-first-admin.sh`

---

## delete-student

Удаляет студента и все связанные данные.

### Endpoint
```
POST /functions/v1/delete-student
Authorization: Bearer <admin-jwt>
```

### Request
```json
{
  "student_id": "uuid"
}
```

### Что делает
1. Удаляет документы студента из Storage
2. Удаляет записи из связанных таблиц
3. Удаляет профиль
4. Удаляет пользователя из `auth.users`

---

## delete-admin

Удаляет администратора.

### Endpoint
```
POST /functions/v1/delete-admin
Authorization: Bearer <admin-jwt>
```

### Request
```json
{
  "admin_id": "uuid"
}
```

### Особенности
- Нельзя удалить самого себя
- Нельзя удалить последнего админа

---

## update-student-email

Изменяет email студента.

### Endpoint
```
POST /functions/v1/update-student-email
Authorization: Bearer <admin-jwt>
```

### Request
```json
{
  "student_id": "uuid",
  "new_email": "new@example.com"
}
```

### Что делает
1. Обновляет email в `auth.users`
2. Обновляет email в `profiles`
3. Отправляет уведомление на новый email

---

## reset-password

Инициирует сброс пароля.

### Endpoint
```
POST /functions/v1/reset-password
```

### Request
```json
{
  "email": "user@example.com"
}
```

### Что делает
1. Генерирует токен сброса
2. Отправляет email со ссылкой на сброс

---

## send-notification

Отправляет уведомление пользователю.

### Endpoint
```
POST /functions/v1/send-notification
Authorization: Bearer <service-role-key>
```

### Request
```json
{
  "user_id": "uuid",
  "type": "application_update",
  "title": "Статус заявки изменён",
  "message": "Ваша заявка была одобрена",
  "send_email": true
}
```

### Типы уведомлений
- `application_update` — изменение заявки
- `document_request` — запрос документа
- `visa_update` — изменение визы
- `dormitory_update` — изменение общежития
- `transfer_update` — изменение трансфера
- `general` — общее

---

## hello

Тестовая функция для проверки работоспособности.

### Endpoint
```
GET /functions/v1/hello
```

### Response
```json
{
  "message": "Hello from Edge Functions!"
}
```

---

## Переменные окружения

Функции используют следующие env переменные:

| Переменная | Назначение |
|------------|------------|
| `SUPABASE_URL` | URL Supabase API |
| `SUPABASE_SERVICE_ROLE_KEY` | Ключ с полным доступом |
| `RESEND_API_KEY` | API ключ Resend |
| `APP_URL` | URL приложения |
| `EMAIL_FROM` | Email отправителя |

### Проверка

```bash
docker exec supabase-edge-functions env | grep -E "SUPABASE|RESEND|APP_URL|EMAIL"
```

---

## Разработка функций

### Создание новой функции

1. Создать папку:
   ```bash
   mkdir deployment/supabase/volumes/functions/my-function
   ```

2. Создать `index.ts`:
   ```typescript
   import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
   import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

   const corsHeaders = {
     'Access-Control-Allow-Origin': '*',
     'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
   }

   serve(async (req) => {
     if (req.method === 'OPTIONS') {
       return new Response('ok', { headers: corsHeaders })
     }

     try {
       const supabase = createClient(
         Deno.env.get('SUPABASE_URL')!,
         Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
       )

       // Логика функции

       return new Response(
         JSON.stringify({ success: true }),
         { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
       )
     } catch (error) {
       return new Response(
         JSON.stringify({ error: error.message }),
         { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
       )
     }
   })
   ```

3. Перезапустить:
   ```bash
   cd deployment/supabase
   docker compose restart functions
   ```

4. Тестировать:
   ```bash
   curl https://api.app.portalchina.ru/functions/v1/my-function
   ```

### Отладка

```bash
# Логи в реальном времени
docker logs -f supabase-edge-functions

# Последние ошибки
docker logs supabase-edge-functions 2>&1 | grep -i error | tail -20
```

