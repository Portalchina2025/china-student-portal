# Схема базы данных

## ER-диаграмма

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              ОСНОВНЫЕ СУЩНОСТИ                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌───────────────┐          ┌─────────────────┐         ┌───────────────┐  │
│   │   auth.users  │          │    profiles     │         │ universities  │  │
│   │   (Supabase)  │◀────────▶│                 │         │               │  │
│   │               │    1:1   │  id (FK)        │         │  id           │  │
│   │  id           │          │  full_name      │         │  name         │  │
│   │  email        │          │  email          │         │  name_en      │  │
│   │  ...          │          │  phone          │         │  name_cn      │  │
│   └───────────────┘          │  city           │         │  city         │  │
│                              │  role           │         │  dormitory_   │  │
│                              │  status         │         │    types      │  │
│                              │  progress       │         └───────┬───────┘  │
│                              └────────┬────────┘                 │          │
│                                       │                          │          │
│                          ┌────────────┼──────────────────────────┘          │
│                          │            │                                     │
│                          ▼            ▼                                     │
│              ┌─────────────────┐  ┌─────────────────┐                       │
│              │   documents     │  │  applications   │                       │
│              │                 │  │                 │                       │
│              │  id             │  │  id             │                       │
│              │  user_id (FK)   │  │  student_id(FK) │                       │
│              │  document_type  │  │  university_id  │                       │
│              │  name           │  │    (FK)         │                       │
│              │  s3_key         │  │  program        │                       │
│              │  s3_bucket      │  │  status         │                       │
│              │  file_size      │  │  priority       │                       │
│              └─────────────────┘  │  progress       │                       │
│                                   │  deadline       │                       │
│                                   └─────────────────┘                       │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                              ЗАЯВКИ НА УСЛУГИ                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌─────────────────┐   ┌──────────────────┐   ┌──────────────────┐         │
│   │  visa_requests  │   │dormitory_requests│   │transfer_requests │         │
│   │                 │   │                  │   │                  │         │
│   │  student_id(FK) │   │  student_id (FK) │   │  student_id (FK) │         │
│   │  visa_type      │   │  university_id   │   │  from_location   │         │
│   │  city           │   │    (FK)          │   │  to_location     │         │
│   │  preferred_date │   │  room_type       │   │  preferred_date  │         │
│   │  status         │   │  status          │   │  passengers      │         │
│   └─────────────────┘   └──────────────────┘   │  status          │         │
│                                                └──────────────────┘         │
│                                                                              │
│   ┌───────────────────────┐                                                 │
│   │  partnership_requests │   (без привязки к студенту)                     │
│   │                       │                                                 │
│   │  full_name            │                                                 │
│   │  email                │                                                 │
│   │  telegram, instagram  │                                                 │
│   │  tiktok               │                                                 │
│   │  status               │                                                 │
│   └───────────────────────┘                                                 │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                              КОНТЕНТ И ФАЙЛЫ                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌─────────────────┐   ┌──────────────────┐   ┌──────────────────────┐     │
│   │  useful_files   │   │    visa_info     │   │currency_exchange_info│     │
│   │                 │   │                  │   │                      │     │
│   │  name           │   │  content         │   │  content             │     │
│   │  description    │   │  checklist_s3_key│   │  guide_s3_key        │     │
│   │  category       │   │                  │   │  telegram_contact    │     │
│   │  s3_key         │   └──────────────────┘   └──────────────────────┘     │
│   │  downloads      │                                                       │
│   │  is_important   │                                                       │
│   └─────────────────┘                                                       │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                              СИСТЕМА И ЛОГИ                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌─────────────────┐   ┌───────────────────────┐   ┌──────────────────┐    │
│   │  notifications  │   │  admin_activity_log   │   │   error_logs     │    │
│   │                 │   │                       │   │                  │    │
│   │  user_id (FK)   │   │  admin_id (FK)        │   │  error_type      │    │
│   │  type           │   │  action               │   │  message         │    │
│   │  title          │   │  target_type          │   │  stack_trace     │    │
│   │  message        │   │  target_id            │   │  user_id         │    │
│   │  is_read        │   │  details              │   │  context         │    │
│   └─────────────────┘   └───────────────────────┘   └──────────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Группы таблиц

### Пользователи и профили

| Таблица | Назначение |
|---------|------------|
| `auth.users` | Аутентификация (Supabase внутренняя) |
| `profiles` | Профили пользователей (студенты и админы) |

### Университеты и заявки

| Таблица | Назначение |
|---------|------------|
| `universities` | Справочник университетов |
| `applications` | Заявки студентов в университеты |
| `application_documents` | Связь заявок с документами |

### Документы и файлы

| Таблица | Назначение |
|---------|------------|
| `documents` | Документы студентов |
| `useful_files` | Полезные файлы для всех |
| `file_categories` | Категории файлов |

### Заявки на услуги

| Таблица | Назначение |
|---------|------------|
| `visa_requests` | Заявки на визу |
| `dormitory_requests` | Заявки на общежитие |
| `transfer_requests` | Заявки на трансфер |
| `partnership_requests` | Заявки на партнёрство |

### Контент

| Таблица | Назначение |
|---------|------------|
| `visa_info` | Информация о визе (контент) |
| `visa_settings` | Настройки визы |
| `currency_exchange_info` | Информация об обмене валют |

### Система

| Таблица | Назначение |
|---------|------------|
| `notifications` | Уведомления пользователей |
| `admin_activity_log` | Лог действий админов |
| `admin_student_activity` | Активность админов со студентами |
| `error_logs` | Логи ошибок |

## Enums (перечисления)

```sql
-- Роли пользователей
CREATE TYPE user_role AS ENUM ('student', 'admin');

-- Статусы заявок
CREATE TYPE application_status AS ENUM (
  'pending',
  'review', 
  'approved',
  'rejected',
  'documents_received',
  'documents_accepted'
);

-- Статусы заявок на услуги
CREATE TYPE request_status AS ENUM (
  'pending',
  'processing',
  'completed',
  'cancelled'
);

-- Типы уведомлений
CREATE TYPE notification_type AS ENUM (
  'application_update',
  'document_request',
  'visa_update',
  'dormitory_update',
  'transfer_update',
  'general'
);
```

## Индексы

Для оптимизации RLS и поиска созданы индексы:

```sql
-- Поиск профиля по ID
CREATE INDEX idx_profiles_id ON profiles(id);

-- Поиск документов по пользователю
CREATE INDEX idx_documents_user_id ON documents(user_id);

-- Поиск заявок по студенту и университету
CREATE INDEX idx_applications_student_id ON applications(student_id);
CREATE INDEX idx_applications_university_id ON applications(university_id);

-- Поиск уведомлений по пользователю
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
```

---

→ Далее: [Таблицы](tables.md)

