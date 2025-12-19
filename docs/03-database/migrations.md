# Миграции базы данных

## Обзор

Миграции хранятся в `deployment/supabase/migrations/` и применяются последовательно.

## Текущие миграции

| Файл | Назначение |
|------|------------|
| `00001_enums.sql` | Enums (user_role, statuses) |
| `00002_profiles.sql` | Таблица profiles |
| `00003_functions.sql` | SQL функции |
| `00004_universities.sql` | Таблица universities |
| `00005_applications.sql` | Таблица applications |
| `00006_documents.sql` | Таблица documents |
| `00007_application_documents.sql` | Связь заявок с документами |
| `00008_file_categories.sql` | Категории файлов |
| `00009_useful_files.sql` | Полезные файлы |
| `00010_visa_settings.sql` | Настройки визы |
| `00011_visa_requests.sql` | Заявки на визу |
| `00012_visa_info.sql` | Информация о визе |
| `00013_dormitory_requests.sql` | Заявки на общежитие |
| `00014_transfer_requests.sql` | Заявки на трансфер |
| `00015_currency_exchange_info.sql` | Обмен валют |
| `00016_partnership_requests.sql` | Заявки на партнёрство |
| `00017_notifications.sql` | Уведомления |
| `00018_admin_activity_log.sql` | Лог активности |
| `00019_admin_student_activity.sql` | Активность со студентами |
| `00020_storage.sql` | Storage buckets и policies |
| `00021_error_logs.sql` | Логи ошибок |
| `00022_optimize_rls_policies.sql` | Оптимизация RLS |
| `00022_performance_indexes.sql` | Индексы производительности |
| `00023_grants.sql` | Права доступа |

## Применение миграций

### Через скрипт (рекомендуется)

```bash
bash scripts/apply-migrations.sh
```

