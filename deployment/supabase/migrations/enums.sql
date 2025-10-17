-- Enum types used across the database
-- Must be created before tables that reference them

CREATE TYPE application_status AS ENUM ('pending', 'review', 'approved', 'rejected', 'documents_received', 'documents_accepted');
CREATE TYPE notification_type AS ENUM ('application_update', 'document_request', 'visa_update', 'general');
CREATE TYPE document_type AS ENUM ('passport', 'certificate', 'photo', 'medical', 'motivation_letter', 'recommendation', 'language_cert', 'other');
CREATE TYPE user_role AS ENUM ('student', 'admin');
