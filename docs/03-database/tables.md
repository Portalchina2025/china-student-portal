# Таблицы базы данных

## profiles

Профили пользователей (студенты и администраторы).

| Поле | Тип | Nullable | Описание |
|------|-----|----------|----------|
| `id` | UUID | NOT NULL | PK, FK → auth.users(id) |
| `full_name` | VARCHAR(255) | NOT NULL | ФИО |
| `email` | VARCHAR(255) | NOT NULL | Email (уникальный) |
| `phone` | VARCHAR(50) | NULL | Телефон |
| `city` | VARCHAR(100) | NULL | Город |
| `country` | VARCHAR(100) | NULL | Страна |
| `birth_date` | DATE | NULL | Дата рождения |
| `comment` | TEXT | NULL | Комментарий менеджера |
| `status` | VARCHAR(50) | DEFAULT 'active' | Статус профиля |
| `progress` | INTEGER | DEFAULT 0 | Прогресс оформления (0-100) |
| `role` | user_role | NOT NULL | Роль: student/admin |
| `enabled_for_dormitory` | BOOLEAN | DEFAULT false | Доступ к общежитию |
| `enabled_for_transfer` | BOOLEAN | DEFAULT false | Доступ к трансферу |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Дата создания |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Дата обновления |

**Триггер:** `update_updated_at` — автоматически обновляет `updated_at`.

---

## universities

Справочник университетов.

| Поле | Тип | Nullable | Описание |
|------|-----|----------|----------|
| `id` | UUID | NOT NULL | PK |
| `name` | VARCHAR(255) | NOT NULL | Название (RU) |
| `name_en` | VARCHAR(255) | NULL | Название (EN) |
| `name_cn` | VARCHAR(255) | NULL | Название (CN) |
| `city` | VARCHAR(100) | NULL | Город |
| `description` | TEXT | NULL | Описание |
| `programs` | JSONB | NULL | Программы обучения |
| `dormitory_types` | JSONB | NULL | Типы комнат: [2, 3, 4] |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Дата создания |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Дата обновления |

**Пример dormitory_types:**
```json
[2, 3, 4]  // 2-местные, 3-местные, 4-местные комнаты
```

---

## applications

Заявки студентов в университеты.

| Поле | Тип | Nullable | Описание |
|------|-----|----------|----------|
| `id` | UUID | NOT NULL | PK |
| `student_id` | UUID | NOT NULL | FK → profiles(id) |
| `university_id` | UUID | NOT NULL | FK → universities(id) |
| `program` | VARCHAR(255) | NULL | Программа обучения |
| `status` | application_status | DEFAULT 'pending' | Статус заявки |
| `priority` | VARCHAR(20) | DEFAULT 'normal' | Приоритет |
| `progress` | INTEGER | DEFAULT 0 | Прогресс (0-100) |
| `deadline` | DATE | NULL | Дедлайн подачи |
| `manager_comment` | TEXT | NULL | Комментарий менеджера |
| `submitted_at` | TIMESTAMPTZ | DEFAULT now() | Дата подачи |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Дата создания |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Дата обновления |

**Статусы:**
- `pending` — на рассмотрении
- `review` — проверяется
- `approved` — одобрено
- `rejected` — отклонено
- `documents_received` — документы получены
- `documents_accepted` — документы приняты

---

## documents

Документы студентов.

| Поле | Тип | Nullable | Описание |
|------|-----|----------|----------|
| `id` | UUID | NOT NULL | PK |
| `user_id` | UUID | NOT NULL | FK → profiles(id) |
| `document_type` | VARCHAR(50) | NOT NULL | Тип документа |
| `name` | VARCHAR(255) | NOT NULL | Название файла |
| `s3_key` | VARCHAR(500) | NOT NULL | Путь в S3 |
| `s3_bucket` | VARCHAR(100) | NOT NULL | Bucket в S3 |
| `file_size` | BIGINT | NULL | Размер в байтах |
| `mime_type` | VARCHAR(100) | NULL | MIME тип |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Дата создания |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Дата обновления |

**Типы документов:**
- `passport` — паспорт
- `certificate` — аттестат
- `photo` — фото
- `medical` — медицинская справка
- `motivation_letter` — мотивационное письмо
- `recommendation` — рекомендация
- `language_cert` — языковой сертификат
- `other` — другое

---

## useful_files

Полезные файлы для всех пользователей.

| Поле | Тип | Nullable | Описание |
|------|-----|----------|----------|
| `id` | UUID | NOT NULL | PK |
| `name` | VARCHAR(255) | NOT NULL | Название |
| `description` | TEXT | NULL | Описание |
| `category` | VARCHAR(50) | NULL | Категория |
| `s3_key` | VARCHAR(500) | NOT NULL | Путь в S3 |
| `s3_bucket` | VARCHAR(100) | NOT NULL | Bucket |
| `file_size` | BIGINT | NULL | Размер в байтах |
| `mime_type` | VARCHAR(100) | NULL | MIME тип |
| `downloads` | INTEGER | DEFAULT 0 | Количество скачиваний |
| `is_important` | BOOLEAN | DEFAULT false | Важный файл |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Дата создания |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Дата обновления |

---

## visa_requests

Заявки на визу.

| Поле | Тип | Nullable | Описание |
|------|-----|----------|----------|
| `id` | UUID | NOT NULL | PK |
| `student_id` | UUID | NOT NULL | FK → profiles(id) |
| `visa_type` | VARCHAR(50) | NULL | Тип визы |
| `city` | VARCHAR(100) | NULL | Город подачи |
| `preferred_date` | DATE | NULL | Предпочтительная дата |
| `status` | request_status | DEFAULT 'pending' | Статус |
| `comment` | TEXT | NULL | Комментарий |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Дата создания |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Дата обновления |

---

## dormitory_requests

Заявки на общежитие.

| Поле | Тип | Nullable | Описание |
|------|-----|----------|----------|
| `id` | UUID | NOT NULL | PK |
| `student_id` | UUID | NOT NULL | FK → profiles(id) |
| `university_id` | UUID | NOT NULL | FK → universities(id) |
| `room_type` | INTEGER | NOT NULL | Тип комнаты (2, 3, 4) |
| `status` | request_status | DEFAULT 'pending' | Статус |
| `comment` | TEXT | NULL | Комментарий |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Дата создания |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Дата обновления |

---

## transfer_requests

Заявки на трансфер.

| Поле | Тип | Nullable | Описание |
|------|-----|----------|----------|
| `id` | UUID | NOT NULL | PK |
| `student_id` | UUID | NOT NULL | FK → profiles(id) |
| `from_location` | VARCHAR(255) | NULL | Откуда |
| `to_location` | VARCHAR(255) | NULL | Куда |
| `preferred_date` | DATE | NULL | Предпочтительная дата |
| `passengers` | INTEGER | DEFAULT 1 | Количество пассажиров |
| `status` | request_status | DEFAULT 'pending' | Статус |
| `comment` | TEXT | NULL | Комментарий |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Дата создания |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Дата обновления |

---

## partnership_requests

Заявки на партнёрство (без привязки к аккаунту).

| Поле | Тип | Nullable | Описание |
|------|-----|----------|----------|
| `id` | UUID | NOT NULL | PK |
| `full_name` | VARCHAR(255) | NOT NULL | ФИО |
| `email` | VARCHAR(255) | NOT NULL | Email |
| `phone` | VARCHAR(50) | NULL | Телефон |
| `city` | VARCHAR(100) | NULL | Город |
| `telegram` | VARCHAR(100) | NULL | Telegram |
| `instagram` | VARCHAR(100) | NULL | Instagram |
| `tiktok` | VARCHAR(100) | NULL | TikTok |
| `other_social` | TEXT | NULL | Другие соцсети |
| `comment` | TEXT | NULL | Комментарий |
| `status` | request_status | DEFAULT 'pending' | Статус |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Дата создания |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Дата обновления |

---

## notifications

Уведомления пользователей.

| Поле | Тип | Nullable | Описание |
|------|-----|----------|----------|
| `id` | UUID | NOT NULL | PK |
| `user_id` | UUID | NOT NULL | FK → profiles(id) |
| `type` | notification_type | NOT NULL | Тип уведомления |
| `title` | VARCHAR(255) | NOT NULL | Заголовок |
| `message` | TEXT | NULL | Текст уведомления |
| `is_read` | BOOLEAN | DEFAULT false | Прочитано |
| `related_id` | UUID | NULL | ID связанной сущности |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Дата создания |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Дата обновления |

---

## admin_activity_log

Лог действий администраторов.

| Поле | Тип | Nullable | Описание |
|------|-----|----------|----------|
| `id` | UUID | NOT NULL | PK |
| `admin_id` | UUID | NOT NULL | FK → profiles(id) |
| `action` | VARCHAR(100) | NOT NULL | Действие |
| `target_type` | VARCHAR(50) | NULL | Тип объекта |
| `target_id` | UUID | NULL | ID объекта |
| `details` | JSONB | NULL | Детали действия |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Дата создания |

---

## error_logs

Логи ошибок приложения.

| Поле | Тип | Nullable | Описание |
|------|-----|----------|----------|
| `id` | UUID | NOT NULL | PK |
| `error_type` | VARCHAR(100) | NOT NULL | Тип ошибки |
| `message` | TEXT | NOT NULL | Сообщение |
| `stack_trace` | TEXT | NULL | Stack trace |
| `user_id` | UUID | NULL | ID пользователя |
| `context` | JSONB | NULL | Контекст ошибки |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Дата создания |

---

→ Далее: [RLS политики](rls-policies.md)

