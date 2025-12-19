# RLS политики

Row Level Security (RLS) обеспечивает контроль доступа на уровне базы данных.

## Принцип работы

1. Каждая таблица имеет RLS политики
2. При запросе PostgreSQL проверяет `auth.uid()` — ID текущего пользователя
3. Роль определяется из `profiles.role`
4. Политика возвращает только разрешённые строки

## Матрица доступа

| Таблица | Студент | Админ |
|---------|---------|-------|
| `profiles` | Только свой | Все |
| `documents` | Только свои | Все |
| `applications` | Только свои | Все |
| `universities` | Только чтение | CRUD |
| `useful_files` | Только чтение | CRUD |
| `visa_requests` | Только свои | Все |
| `dormitory_requests` | Только свои | Все |
| `transfer_requests` | Только свои | Все |
| `partnership_requests` | — (публичная форма) | Все |
| `notifications` | Только свои | Все |

## Политики по таблицам

### profiles

```sql
-- Включить RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Пользователь видит только свой профиль
CREATE POLICY "Users can view own profile"
ON profiles FOR SELECT
USING (auth.uid() = id);

-- Админ видит все профили
CREATE POLICY "Admins can view all profiles"
ON profiles FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Только админ может изменять профили
CREATE POLICY "Admins can update profiles"
ON profiles FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);
```

### documents

```sql
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Студент видит только свои документы
CREATE POLICY "Users can view own documents"
ON documents FOR SELECT
USING (auth.uid() = user_id);

-- Админ видит все документы
CREATE POLICY "Admins can view all documents"
ON documents FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Только админ может загружать/удалять документы
CREATE POLICY "Admins can manage documents"
ON documents FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);
```

### applications

```sql
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

-- Студент видит только свои заявки
CREATE POLICY "Users can view own applications"
ON applications FOR SELECT
USING (auth.uid() = student_id);

-- Админ видит все заявки
CREATE POLICY "Admins can view all applications"
ON applications FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Только админ может управлять заявками
CREATE POLICY "Admins can manage applications"
ON applications FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);
```

### universities

```sql
ALTER TABLE universities ENABLE ROW LEVEL SECURITY;

-- Все могут читать университеты
CREATE POLICY "Anyone can view universities"
ON universities FOR SELECT
USING (true);

-- Только админ может изменять
CREATE POLICY "Admins can manage universities"
ON universities FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);
```

### useful_files

```sql
ALTER TABLE useful_files ENABLE ROW LEVEL SECURITY;

-- Все авторизованные могут читать
CREATE POLICY "Authenticated users can view files"
ON useful_files FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Только админ может управлять
CREATE POLICY "Admins can manage useful files"
ON useful_files FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);
```

### notifications

```sql
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Пользователь видит только свои уведомления
CREATE POLICY "Users can view own notifications"
ON notifications FOR SELECT
USING (auth.uid() = user_id);

-- Пользователь может отмечать свои уведомления как прочитанные
CREATE POLICY "Users can update own notifications"
ON notifications FOR UPDATE
USING (auth.uid() = user_id);

-- Админ может создавать уведомления
CREATE POLICY "Admins can create notifications"
ON notifications FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);
```

### partnership_requests

```sql
ALTER TABLE partnership_requests ENABLE ROW LEVEL SECURITY;

-- Любой может создать заявку на партнёрство
CREATE POLICY "Anyone can create partnership request"
ON partnership_requests FOR INSERT
WITH CHECK (true);

-- Только админ видит заявки
CREATE POLICY "Admins can view partnership requests"
ON partnership_requests FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);
```

## Оптимизация RLS

### Индексы

Для быстрой проверки роли:

```sql
CREATE INDEX idx_profiles_id ON profiles(id);
CREATE INDEX idx_profiles_role ON profiles(role);
```

### Кэширование роли

В сложных политиках роль проверяется через подзапрос. Для оптимизации:

```sql
-- Создать функцию для проверки роли
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Использовать в политике
CREATE POLICY "Admins can view all"
ON some_table FOR SELECT
USING (is_admin());
```

## Troubleshooting

### Ошибка доступа

```sql
-- Проверить текущего пользователя
SELECT auth.uid();

-- Проверить роль
SELECT role FROM profiles WHERE id = auth.uid();

-- Проверить политики таблицы
SELECT * FROM pg_policies WHERE tablename = 'table_name';
```

### Политика не применяется

1. Проверить что RLS включён:
   ```sql
   SELECT relrowsecurity FROM pg_class WHERE relname = 'table_name';
   ```

2. Проверить что подключение через PostgREST, а не напрямую:
   - `postgres` user обходит RLS
   - `authenticated` role подчиняется RLS

### Отладка политики

```sql
-- Временно отключить RLS (только для отладки!)
ALTER TABLE table_name DISABLE ROW LEVEL SECURITY;

-- Не забыть включить обратно!
ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;
```

---

→ Далее: [Миграции](migrations.md)

