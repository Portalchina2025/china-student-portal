# Файловое хранилище

## Архитектура

```
Frontend (React)
    │
    ▼ Supabase Client SDK
Supabase Storage API
    │
    ▼ S3 Protocol
Timeweb S3 (s3.twcstorage.ru)
    │
    └── bucket/
        └── stub/
            ├── documents/        # Приватные документы студентов
            └── useful-files/     # Публичные файлы
```

## Timeweb S3

Провайдер: [Timeweb Cloud](https://timeweb.cloud/) → Хранилище S3

| Параметр | Значение |
|----------|----------|
| Endpoint | `https://s3.twcstorage.ru` |
| Region | `ru-1` |
| Tenant ID | `stub` |

### Buckets по окружениям

| Окружение | Bucket | Файлов |
|-----------|--------|--------|
| **Production** | `68aeef5d-china-students-portal-prod` | 262 |
| **Development** | `68aeef5d-china-students-portal-dev` | 25 |

### Переменные окружения

```bash
S3_PROTOCOL=https
S3_ENDPOINT=s3.twcstorage.ru
S3_REGION=ru-1

# Production
S3_BUCKET=68aeef5d-china-students-portal-prod

# Development
S3_BUCKET=68aeef5d-china-students-portal-dev
```

## Buckets

### documents (приватный)

Документы студентов: паспорта, аттестаты, справки.

| Параметр | Значение |
|----------|----------|
| Путь в S3 | `stub/documents/` |
| Доступ | Только через RLS |
| RLS | Студент видит только свои документы |

**Структура:**
```
stub/documents/
└── {user_id}/
    └── {category}/
        └── {timestamp}_{filename}

Пример:
stub/documents/
└── a1b2c3d4-e5f6-7890/
    └── passport/
        └── 1702987654321_passport_scan.pdf
```

### useful-files (публичный)

Полезные файлы: инструкции, чек-листы, гайды.

| Параметр | Значение |
|----------|----------|
| Путь в S3 | `stub/useful-files/` |
| Доступ | Публичный (чтение) |
| Запись | Только админы |

**Структура:**
```
stub/useful-files/
└── {category}/
    └── {timestamp}_{filename}

Пример:
stub/useful-files/
└── visa/
    └── 1702987654321_visa_checklist.pdf
```

## Именование файлов

При загрузке файлы автоматически переименовываются:

1. **Транслитерация** — кириллица заменяется на латиницу
2. **Очистка** — удаляются спецсимволы
3. **Timestamp** — добавляется уникальный префикс

```
Исходный:    Паспорт Иванова.pdf
Результат:   1702987654321_pasport_ivanova.pdf
```

**Функция:** `sanitizeFileName()` в `shared/lib/storage/`

## Операции с файлами

### Загрузка

```typescript
import { useFileUpload } from '@shared/hooks';

const { uploadFile, isUploading, progress } = useFileUpload();

await uploadFile({
  file: selectedFile,
  bucket: 'documents',
  category: 'passport',
  userId: studentId,
});
```

### Скачивание

```typescript
import { useFileDownload } from '@shared/hooks';

const { downloadFile, isDownloading } = useFileDownload();

await downloadFile({
  bucket: 'documents',
  path: 'a1b2c3d4/passport/1702987654321_passport.pdf',
  filename: 'passport.pdf',
});
```

### Удаление

```typescript
import { useFileDelete } from '@shared/hooks';

const { deleteFile, isDeleting } = useFileDelete();

await deleteFile({
  bucket: 'documents',
  path: 'a1b2c3d4/passport/1702987654321_passport.pdf',
});
```

## Валидация

При загрузке проверяется:

| Параметр | Ограничение |
|----------|-------------|
| Размер файла | Макс. 50 MB |
| MIME типы | PDF, изображения, документы |
| Расширения | .pdf, .jpg, .png, .doc, .docx |

**Конфигурация:** `shared/config/storage.ts`

## RLS политики Storage

### documents bucket

```sql
-- Студент может читать свои документы
CREATE POLICY "Students can read own documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'documents' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Админы могут всё
CREATE POLICY "Admins have full access"
ON storage.objects
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);
```

### useful-files bucket

```sql
-- Все могут читать полезные файлы
CREATE POLICY "Anyone can read useful files"
ON storage.objects FOR SELECT
USING (bucket_id = 'useful-files');

-- Только админы могут загружать
CREATE POLICY "Admins can upload useful files"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'useful-files' AND
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);
```

## Метаданные

Метаданные файлов хранятся в PostgreSQL:

### Таблица documents

```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  document_type VARCHAR(50),
  name VARCHAR(255),
  s3_key VARCHAR(500),
  s3_bucket VARCHAR(100),
  file_size BIGINT,
  mime_type VARCHAR(100),
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);
```

### Таблица useful_files

```sql
CREATE TABLE useful_files (
  id UUID PRIMARY KEY,
  name VARCHAR(255),
  description TEXT,
  category VARCHAR(50),
  s3_key VARCHAR(500),
  s3_bucket VARCHAR(100),
  file_size BIGINT,
  mime_type VARCHAR(100),
  downloads INTEGER DEFAULT 0,
  is_important BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);
```

## Troubleshooting

### Файл не загружается

1. Проверить логи Storage:
   ```bash
   docker logs supabase-storage
   ```

2. Проверить S3 credentials:
   ```bash
   docker exec supabase-storage env | grep S3
   ```

3. Проверить RLS политики в Supabase Studio

### Файл не скачивается

1. Проверить что файл существует в S3:
   ```bash
   # Через S3 CLI
   aws s3 ls s3://68aeef5d-china-students-portal-dev/stub/documents/
   ```

2. Проверить RLS политики

### Ошибка доступа

1. Проверить роль пользователя в `profiles`
2. Проверить путь файла (должен содержать `user_id` для documents)
3. Проверить токен авторизации

## Бэкап файлов

Файлы в S3 бэкапятся на стороне Timeweb. Для дополнительного бэкапа:

```bash
# Синхронизация в локальную папку
aws s3 sync s3://68aeef5d-china-students-portal-dev ./backup-s3/
```

