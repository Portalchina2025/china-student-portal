-- Enum types used across the database
-- Must be created before tables that reference them

CREATE TYPE application_status AS ENUM (
  'pending',                 -- На рассмотрении
  'documents_requested',     -- Запрос доп. документов
  'documents_accepted',      -- Документы приняты
  'preliminary_admission',   -- Предварительное зачисление
  'invitation_received',     -- Приглашение получено
  'rejected'                 -- Заявка отклонена
);
CREATE TYPE notification_type AS ENUM ('application_update', 'document_request', 'visa_update', 'general');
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
  'other'               -- Другое
);
CREATE TYPE user_role AS ENUM ('student', 'admin');
