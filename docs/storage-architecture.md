# Storage Architecture

**Дата создания:** 2025-10-11
**Версия:** 1.0
**Статус:** Production-ready

---

## Оглавление

- [Общий обзор](#общий-обзор)
- [S3 Backend Configuration](#s3-backend-configuration)
- [Storage Structure](#storage-structure)
- [File Naming Convention](#file-naming-convention)
- [Buckets и Access Policies](#buckets-и-access-policies)
- [Environment Variables](#environment-variables)
- [File Operations](#file-operations)
- [Troubleshooting](#troubleshooting)
- [Migration Guide](#migration-guide)

---

## Общий обзор

China Student Portal использует **Supabase Storage** в режиме **S3 backend** для хранения файлов. Все файлы физически хранятся в S3-совместимом хранилище **Timeweb.cloud**, а Supabase Storage выступает в роли proxy с встроенными RLS политиками и управлением доступом.

### Архитектурная схема

```
Frontend (React)
    ↓ (Supabase Client SDK)
Supabase Storage API (Kong Gateway :8000)
    ↓ (S3 Protocol)
Timeweb.cloud S3
    └── Bucket: 68aeef5d-china-students-portal-dev
        └── stub/ (tenant_id для self-hosted)
            ├── documents/ (приватный bucket)
            └── useful-files/ (публичный bucket)
```

### Ключевые компоненты

1. **Supabase Storage Container** - Docker контейнер, обрабатывающий запросы и проксирующий в S3
2. **S3 Backend (Timeweb.cloud)** - физическое хранилище файлов
3. **PostgreSQL** - метаданные файлов (таблицы: `documents`, `useful_files`)
4. **RLS Policies** - контроль доступа на уровне БД
5. **Storage Policies** - дополнительный контроль доступа на уровне Storage API

---

## S3 Backend Configuration

### Как работает S3 интеграция

Supabase Storage может работать в двух режимах:
- **File mode** (по умолчанию) - файлы хранятся в локальной файловой системе контейнера
- **S3 mode** - файлы хранятся в S3-совместимом хранилище

В нашем проекте используется **S3 mode**.

### Настройка (выполнена 2025-10-11)

**Шаг 1: Environment Variables**

Добавлены в `/root/workdir/n8n-installer/supabase/docker/.env`:

```bash
# S3 Storage Configuration
S3_PROTOCOL=https
S3_ENDPOINT=s3.twcstorage.ru
S3_REGION=ru-1
S3_BUCKET=68aeef5d-china-students-portal-dev
S3_ACCESS_KEY_ID=2CGEO25MLUUSM64FS95D
S3_SECRET_ACCESS_KEY=uh1QHNnTaTzH384dDEJNFByNl209yr4Na0qnOFQk
```

**Шаг 2: docker-compose.yml**

Обновлен сервис `storage` (строки 266-275):

```yaml
storage:
  image: supabase/storage-api:v1.5.1
  depends_on:
    db:
      condition: service_healthy
  restart: unless-stopped
  healthcheck:
    test: ["CMD", "wget", "--no-verbose", "--tries=1", "--spider", "http://localhost:5000/status"]
    timeout: 5s
    interval: 5s
    retries: 3
  environment:
    ANON_KEY: ${ANON_KEY}
    SERVICE_KEY: ${SERVICE_ROLE_KEY}
    POSTGREST_URL: http://rest:3000
    PGRST_JWT_SECRET: ${JWT_SECRET}
    DATABASE_URL: ${DATABASE_URL}
    FILE_SIZE_LIMIT: 52428800
    STORAGE_BACKEND: s3  # ← БЫЛО: file
    TENANT_ID: stub
    REGION: ${S3_REGION}
    GLOBAL_S3_BUCKET: ${S3_BUCKET}
    GLOBAL_S3_PROTOCOL: ${S3_PROTOCOL}
    GLOBAL_S3_ENDPOINT: ${S3_ENDPOINT}
    AWS_ACCESS_KEY_ID: ${S3_ACCESS_KEY_ID}
    AWS_SECRET_ACCESS_KEY: ${S3_SECRET_ACCESS_KEY}
    # ... другие переменные
```

**Шаг 3: Перезапуск контейнера**

```bash
cd /root/workdir/n8n-installer/supabase/docker
docker compose -p localai restart storage
```

**Проверка:**
```bash
docker logs supabase-storage | grep -i s3
# Должно быть: "Storage backend: s3"
```

---

## Storage Structure

### Путь к файлам в S3

Полный путь файла в S3:
```
s3://68aeef5d-china-students-portal-dev/stub/{bucket_name}/{category}/{timestamp}_{filename}
```

Пример:
```
s3://68aeef5d-china-students-portal-dev/stub/useful-files/guides/1760091166392_25_fraz.pdf
```

### Структура папок

```
S3 Bucket: 68aeef5d-china-students-portal-dev
└── stub/                               # TENANT_ID для self-hosted Supabase
    ├── documents/                      # Приватный bucket для документов студентов
    │   └── {user_id}/                  # Папка каждого студента
    │       ├── 1760091234567_passport.pdf
    │       ├── 1760091234568_certificate.pdf
    │       └── 1760091234569_photo.jpg
    │
    └── useful-files/                   # Публичный bucket для полезных файлов
        ├── guides/                     # Категория: гайды
        │   ├── 1760091166392_25_fraz.pdf
        │   └── 1760091166393_visa_guide.pdf
        ├── forms/                      # Категория: формы/бланки
        │   └── 1760091166394_application_form.pdf
        ├── presentations/              # Категория: презентации
        ├── videos/                     # Категория: видео (если поддержка добавится)
        └── other/                      # Категория: другое
```

### Зачем `stub/` в пути?

`stub` - это `TENANT_ID` для self-hosted Supabase. В официальном облачном Supabase это ID проекта. Для self-hosted используется захардкоженное значение `stub`.

Это позволяет изолировать файлы разных проектов при использовании одного S3 bucket.

---

## File Naming Convention

### Проблема с именами файлов

S3 и многие системы имеют проблемы с:
- Кириллическими символами (русские буквы)
- Пробелами в именах
- Специальными символами (`#`, `%`, `&`, и т.д.)

**Пример проблемного имени:**
```
"25 фраз на китайском.pdf"  ← НЕ РАБОТАЕТ в S3
```

### Решение: File Sanitization

Реализованы функции в `src/shared/lib/validation/fileValidation.ts:205-278`:

#### 1. `sanitizeFileName(filename: string): string`

Очищает имя файла от проблемных символов:

```typescript
/**
 * Sanitizes filename for S3 storage
 * - Transliterates Cyrillic to Latin
 * - Replaces spaces with underscores
 * - Removes special characters
 * - Preserves file extension
 */
export function sanitizeFileName(filename: string): string {
  const ext = filename.substring(filename.lastIndexOf('.'));
  const name = filename.substring(0, filename.lastIndexOf('.'));

  // Транслитерация кириллицы
  const transliterated = name
    .split('')
    .map(char => CYRILLIC_TO_LATIN_MAP[char] || char)
    .join('');

  // Очистка
  const cleaned = transliterated
    .replace(/\s+/g, '_')           // пробелы → _
    .replace(/[^a-zA-Z0-9_.-]/g, '') // удалить спецсимволы
    .replace(/_+/g, '_')            // множественные _ → один _
    .toLowerCase();

  return cleaned + ext;
}
```

**Пример:**
```javascript
sanitizeFileName("25 фраз на китайском.pdf")
// → "25_fraz_na_kitayskom.pdf"
```

#### 2. `generateUniqueFileName(category: string, filename: string): string`

Добавляет timestamp для уникальности и путь категории:

```typescript
/**
 * Generates unique filename with timestamp prefix and category path
 * @param category - File category (guides, forms, presentations, etc.)
 * @param filename - Original filename (will be sanitized)
 * @returns Full path: "category/timestamp_sanitized_name.ext"
 */
export function generateUniqueFileName(category: string, filename: string): string {
  const timestamp = Date.now();
  const sanitized = sanitizeFileName(filename);
  return `${category}/${timestamp}_${sanitized}`;
}
```

**Пример:**
```javascript
generateUniqueFileName("guides", "25 фраз.pdf")
// → "guides/1760091166392_25_fraz.pdf"
```

### Транслитерационная таблица

Используется кастомная таблица `CYRILLIC_TO_LATIN_MAP`:

```typescript
const CYRILLIC_TO_LATIN_MAP: Record<string, string> = {
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd',
  'е': 'e', 'ё': 'yo', 'ж': 'zh', 'з': 'z', 'и': 'i',
  'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n',
  'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't',
  'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch',
  'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '',
  'э': 'e', 'ю': 'yu', 'я': 'ya',
  // ... заглавные буквы
};
```

### Использование в коде

```typescript
import { generateUniqueFileName, sanitizeFileName } from '@/shared/lib/validation';

// При загрузке файла
const file = event.target.files[0];
const s3Key = generateUniqueFileName(selectedCategory, file.name);
// s3Key = "guides/1760091166392_25_fraz.pdf"

// Загрузка в Supabase Storage
const { data, error } = await supabase.storage
  .from('useful-files')
  .upload(s3Key, file);
```

---

## Buckets и Access Policies

### Bucket: `documents` (приватный)

**Назначение:** Хранение документов студентов (паспорта, сертификаты, фото)

**Таблица БД:** `documents`

**RLS политики:**

```sql
-- Студенты: только SELECT своих документов
CREATE POLICY "Students can view own documents"
ON documents FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Админы: полный доступ
CREATE POLICY "Admins full access to documents"
ON documents FOR ALL
TO authenticated
USING (auth.jwt()->>'role' = 'admin')
WITH CHECK (auth.jwt()->>'role' = 'admin');
```

**Storage Policies:**

```sql
-- Студенты: SELECT только своих файлов
CREATE POLICY "Students can download own documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Админы: полный доступ
CREATE POLICY "Admins full access to documents bucket"
ON storage.objects FOR ALL
TO authenticated
USING (
  bucket_id = 'documents' AND
  auth.jwt()->>'role' = 'admin'
);
```

### Bucket: `useful-files` (публичный для чтения)

**Назначение:** База полезных файлов для всех студентов (~20 PDF)

**Таблица БД:** `useful_files`

**RLS политики:**

```sql
-- Студенты: SELECT всех файлов
CREATE POLICY "Students can view all useful files"
ON useful_files FOR SELECT
TO authenticated
USING (is_active = true);

-- Админы: полный доступ
CREATE POLICY "Admins full access to useful files"
ON useful_files FOR ALL
TO authenticated
USING (auth.jwt()->>'role' = 'admin')
WITH CHECK (auth.jwt()->>'role' = 'admin');
```

**Storage Policies:**

```sql
-- Публичный доступ на чтение
CREATE POLICY "Anyone can download useful files"
ON storage.objects FOR SELECT
TO public, authenticated
USING (bucket_id = 'useful-files');

-- Только админы могут загружать/удалять
CREATE POLICY "Admins can upload useful files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'useful-files' AND
  auth.jwt()->>'role' = 'admin'
);

CREATE POLICY "Admins can delete useful files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'useful-files' AND
  auth.jwt()->>'role' = 'admin'
);
```

---

## Environment Variables

### Для Docker Supabase Storage

Расположение: `/root/workdir/n8n-installer/supabase/docker/.env`

```bash
# S3 Provider Settings
S3_PROTOCOL=https                                      # http или https
S3_ENDPOINT=s3.twcstorage.ru                          # S3 endpoint (без протокола)
S3_REGION=ru-1                                        # Регион S3
S3_BUCKET=68aeef5d-china-students-portal-dev          # Имя bucket

# S3 Credentials
S3_ACCESS_KEY_ID=2CGEO25MLUUSM64FS95D                 # Access Key
S3_SECRET_ACCESS_KEY=uh1QHNnTaTzH384dDEJNFByNl209yr4Na0qnOFQk  # Secret Key

# Storage Configuration (docker-compose.yml использует эти переменные)
STORAGE_BACKEND=s3                                    # s3 или file
TENANT_ID=stub                                        # для self-hosted всегда stub
FILE_SIZE_LIMIT=52428800                              # 50MB в байтах
```

### Для Frontend (Vite)

Расположение: `/root/workdir/china-student-portal/.env`

```bash
# Supabase Configuration
VITE_SUPABASE_URL=http://localhost:8000               # Kong Gateway
VITE_SUPABASE_ANON_KEY=<your-anon-key>                # Anonymous Key
VITE_SUPABASE_SERVICE_ROLE_KEY=<your-service-key>     # Service Role Key (не используется в frontend)
```

**Важно:** Frontend **НЕ** нуждается в прямом доступе к S3. Все операции проходят через Supabase Storage API.

---

## File Operations

### Upload файла (админ)

```typescript
import { useFileUpload } from '@/shared/hooks/useFileUpload';
import { generateUniqueFileName } from '@/shared/lib/validation';

const { upload, uploading, progress, error } = useFileUpload();

const handleUpload = async (file: File, category: string) => {
  // 1. Генерация уникального имени
  const s3Key = generateUniqueFileName(category, file.name);

  // 2. Загрузка в S3 через Supabase Storage
  const result = await upload({
    file,
    bucket: 'useful-files',
    path: s3Key,
    metadata: {
      name: file.name,              // Оригинальное имя
      category: category,
      uploadedBy: user.id,
    }
  });

  if (result.success) {
    // 3. Сохранение метаданных в БД
    await supabase.from('useful_files').insert({
      name: file.name,
      s3_key: s3Key,
      s3_bucket: 'useful-files',
      file_size: file.size,
      mime_type: file.type,
      category: category,
      uploaded_by: user.id,
    });
  }
};
```

**Progress tracking:**
```tsx
{uploading && (
  <Progress value={progress} className="w-full" />
)}
```

### Download файла

```typescript
import { useFileDownload } from '@/shared/hooks/useFileDownload';

const { download, downloading } = useFileDownload();

const handleDownload = async (file: UsefulFile) => {
  await download({
    bucket: file.s3_bucket,
    path: file.s3_key,
    filename: file.name,  // Оригинальное имя для сохранения
  });
};
```

### Delete файла

```typescript
import { useFileDelete } from '@/shared/hooks/useFileDelete';

const { deleteFile, deleting } = useFileDelete();

const handleDelete = async (file: UsefulFile) => {
  // Удаление из S3 и БД (транзакционно)
  await deleteFile({
    bucket: file.s3_bucket,
    path: file.s3_key,
    metadata: {
      tableName: 'useful_files',
      recordId: file.id,
    }
  });
};
```

**Важно:** Хук `useFileDelete` выполняет rollback если удаление из S3 не удалось.

---

## Troubleshooting

### Проблема: Файлы не загружаются в S3

**Симптомы:**
- Ошибка `S3 connection failed`
- Timeout при загрузке
- 403 Forbidden

**Решение:**

1. **Проверить S3 credentials:**
```bash
cd /root/workdir/n8n-installer/supabase/docker
cat .env | grep S3_
```

2. **Проверить логи storage контейнера:**
```bash
docker logs supabase-storage | tail -50
```

Искать строки:
- `Storage backend: s3` ✅
- `S3 connection error` ❌

3. **Проверить доступность S3 endpoint:**
```bash
curl -I https://s3.twcstorage.ru
# Должно вернуть 200 или 403 (если без credentials)
```

4. **Перезапустить storage контейнер:**
```bash
docker compose -p localai restart storage
docker logs supabase-storage -f  # Смотреть логи в реальном времени
```

### Проблема: Кириллические имена не работают

**Симптомы:**
- Файл загружается, но имя искажено
- Ошибка при скачивании файла

**Решение:**

Убедитесь что используются функции sanitization:

```typescript
// ❌ НЕПРАВИЛЬНО
const s3Key = `guides/${file.name}`;  // "guides/25 фраз.pdf" - не работает

// ✅ ПРАВИЛЬНО
import { generateUniqueFileName } from '@/shared/lib/validation';
const s3Key = generateUniqueFileName('guides', file.name);  // "guides/1760091166392_25_fraz.pdf"
```

### Проблема: Дубликаты файлов

**Симптомы:**
- Файл с таким же именем перезаписывается
- Старая версия файла пропадает

**Решение:**

Используйте `generateUniqueFileName()` - она добавляет timestamp:

```typescript
const s3Key = generateUniqueFileName(category, file.name);
// Каждый вызов генерирует уникальный timestamp:
// guides/1760091166392_file.pdf
// guides/1760091166393_file.pdf  <- другой timestamp
```

### Проблема: Storage Policies не работают

**Симптомы:**
- Студент может удалять файлы
- Админ не может загружать файлы
- 403 Forbidden при корректных credentials

**Решение:**

1. **Проверить RLS политики в БД:**
```sql
SELECT * FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects';
```

2. **Проверить роль пользователя:**
```sql
SELECT auth.jwt()->>'role' as role;
```

3. **Пересоздать политики:**
```bash
cd /root/workdir/china-student-portal
source .env
supabase db push --db-url "$SUPABASE_DB_URL"
```

### Проблема: Контейнер storage падает

**Симптомы:**
- `docker ps` не показывает `supabase-storage`
- `docker logs supabase-storage` показывает ошибки

**Решение:**

1. **Проверить логи:**
```bash
docker logs supabase-storage --tail 100
```

2. **Проверить healthcheck:**
```bash
docker inspect supabase-storage | jq '.[0].State.Health'
```

3. **Проверить environment variables:**
```bash
docker exec supabase-storage env | grep -E 'S3|STORAGE'
```

Должны быть:
- `STORAGE_BACKEND=s3`
- `GLOBAL_S3_ENDPOINT=s3.twcstorage.ru`
- `AWS_ACCESS_KEY_ID=...`
- `AWS_SECRET_ACCESS_KEY=...`

4. **Пересоздать контейнер:**
```bash
cd /root/workdir/n8n-installer/supabase/docker
docker compose -p localai down storage
docker compose -p localai up -d storage
```

### Проблема: ImgProxy не работает с S3

**Симптомы:**
- Изображения не обрабатываются ImgProxy
- ImgProxy возвращает 404 для S3 файлов

**Решение:**

ImgProxy в текущей конфигурации использует `IMGPROXY_LOCAL_FILESYSTEM_ROOT: /`. Для работы с S3 нужно:

1. **Добавить S3 credentials в ImgProxy:**

Отредактировать `docker-compose.yml`, добавить в сервис `imgproxy`:

```yaml
imgproxy:
  environment:
    IMGPROXY_USE_S3: "true"
    IMGPROXY_S3_ENDPOINT: ${S3_ENDPOINT}
    IMGPROXY_S3_REGION: ${S3_REGION}
    AWS_ACCESS_KEY_ID: ${S3_ACCESS_KEY_ID}
    AWS_SECRET_ACCESS_KEY: ${S3_SECRET_ACCESS_KEY}
```

2. **Перезапустить ImgProxy:**
```bash
docker compose -p localai restart imgproxy
```

**Примечание:** Это некритично для текущего функционала, так как используются PDF файлы, а не изображения.

---

## Migration Guide

### Миграция с Local Filesystem на S3

Если файлы уже хранились в local filesystem контейнера, их нужно перенести в S3.

**Шаг 1: Экспорт файлов из контейнера**

```bash
# Создать временную директорию
mkdir -p /tmp/supabase-storage-backup

# Скопировать файлы из контейнера
docker cp supabase-storage:/var/lib/storage/. /tmp/supabase-storage-backup/
```

**Шаг 2: Загрузка в S3 через AWS CLI**

```bash
# Установить AWS CLI (если нет)
sudo apt install awscli

# Настроить credentials
aws configure set aws_access_key_id 2CGEO25MLUUSM64FS95D
aws configure set aws_secret_access_key uh1QHNnTaTzH384dDEJNFByNl209yr4Na0qnOFQk
aws configure set region ru-1

# Загрузить файлы в S3
aws s3 sync /tmp/supabase-storage-backup/ \
  s3://68aeef5d-china-students-portal-dev/stub/ \
  --endpoint-url https://s3.twcstorage.ru
```

**Шаг 3: Обновить метаданные в БД**

```sql
-- Обновить s3_bucket для всех документов
UPDATE documents SET s3_bucket = 'documents' WHERE s3_bucket IS NULL;

-- Обновить s3_bucket для всех useful_files
UPDATE useful_files SET s3_bucket = 'useful-files' WHERE s3_bucket IS NULL;
```

**Шаг 4: Переключить на S3 режим**

Следовать инструкциям из раздела [S3 Backend Configuration](#s3-backend-configuration).

**Шаг 5: Тестирование**

```bash
# Проверить что файлы доступны через Supabase Storage API
curl -X GET "http://localhost:8000/storage/v1/object/useful-files/guides/test.pdf" \
  -H "Authorization: Bearer $ANON_KEY"
```

### Миграция на другой S3 provider

Если нужно переключиться с Timeweb.cloud на другой S3 provider (AWS, DigitalOcean Spaces, MinIO):

1. **Обновить environment variables:**

```bash
# В .env изменить:
S3_ENDPOINT=s3.amazonaws.com  # или другой endpoint
S3_REGION=us-east-1           # нужный регион
S3_BUCKET=new-bucket-name
S3_ACCESS_KEY_ID=new-key
S3_SECRET_ACCESS_KEY=new-secret
```

2. **Скопировать данные между S3 buckets:**

```bash
# Через AWS CLI
aws s3 sync \
  s3://68aeef5d-china-students-portal-dev \
  s3://new-bucket-name \
  --source-region ru-1 \
  --region us-east-1
```

3. **Перезапустить storage:**

```bash
docker compose -p localai restart storage
```

---

## Best Practices

### 1. Всегда используйте sanitization

```typescript
// ✅ ПРАВИЛЬНО
import { generateUniqueFileName } from '@/shared/lib/validation';
const s3Key = generateUniqueFileName(category, file.name);

// ❌ НЕПРАВИЛЬНО
const s3Key = `${category}/${file.name}`;
```

### 2. Проверяйте размер файла перед загрузкой

```typescript
import { validateFileSize } from '@/shared/lib/validation';

if (!validateFileSize(file.size)) {
  toast.error('Файл слишком большой (макс. 10MB)');
  return;
}
```

### 3. Используйте progress tracking для больших файлов

```typescript
const { upload, progress } = useFileUpload();

// UI
{uploading && <Progress value={progress} />}
```

### 4. Всегда удаляйте файлы из S3 при удалении из БД

```typescript
// ✅ ПРАВИЛЬНО - используйте useFileDelete hook
const { deleteFile } = useFileDelete();
await deleteFile({ bucket, path, metadata: { tableName, recordId } });

// ❌ НЕПРАВИЛЬНО - только БД, файл остается в S3
await supabase.from('useful_files').delete().eq('id', fileId);
```

### 5. Храните метаданные в БД

Не полагайтесь только на S3 metadata. Всегда храните:
- Оригинальное имя файла
- Размер файла
- MIME type
- Дата загрузки
- Кто загрузил

### 6. Используйте RLS политики

Всегда проверяйте доступ на уровне БД и Storage Policies.

---

## Changelog

### v1.0 - 2025-10-11
- Initial version
- S3 Backend Configuration documented
- File Naming Convention with sanitization
- Troubleshooting guide
- Migration guide

---

## Контакты для поддержки

- **Проект:** China Student Portal
- **Документация:** `/docs`
- **Инфраструктура:** [docs/infra.md](./infra.md)
- **Supabase:** [docs/supabase.md](./supabase.md)

---

**Последнее обновление:** 2025-10-11
**Автор:** Project Manager Agent
**Версия:** 1.0
