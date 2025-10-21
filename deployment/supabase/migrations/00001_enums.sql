-- Enum types used across the database
-- Must be created before tables that reference them

DO $$ BEGIN
  CREATE TYPE application_status AS ENUM (
    'pending',                 -- На рассмотрении
    'review',                  -- На проверке
    'approved',                -- Одобрено
    'rejected',                -- Заявка отклонена
    'documents_received',      -- Документы получены
    'documents_accepted',      -- Документы приняты
    'documents_requested',     -- Запрос доп. документов
    'preliminary_admission',   -- Предварительное зачисление
    'invitation_received'      -- Приглашение получено
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE notification_type AS ENUM (
    'application_update',
    'document_request',
    'visa_update',
    'general'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE document_type AS ENUM (
    'passport',           -- Загран. паспорт
    'certificate',        -- Аттестат
    'study_reference',    -- Справка об обучении
    'criminal_record',    -- Справка о несудимости
    'photo',              -- Фотография 3х4
    'medical',            -- Медицинская справка
    'language_cert',      -- Сертификат о владении языком
    'recommendation',     -- Рекомендательные письма
    'motivation_letter',  -- Мотивационное письмо
    'portfolio',          -- Портфолио
    'invitation',         -- Приглашение (JW202 / JW201)
    'other'               -- Другое
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('student', 'admin');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
