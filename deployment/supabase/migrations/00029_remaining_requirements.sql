-- Migration: Remaining LK requirements
-- 1. responsible_admin_id on profiles
-- 2. application_form document type
-- 3. New notification types (document_upload, student_activity)
-- 4. admission entity type for notifications
-- 5. Update homework notification trigger -> responsible admin only
-- 6. Document upload notification trigger
-- 7. RLS: allow students to insert own documents + storage

-- ============================================================================
-- 1. Add responsible_admin_id to profiles
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS responsible_admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_responsible_admin ON public.profiles(responsible_admin_id);

COMMENT ON COLUMN public.profiles.responsible_admin_id IS 'Ответственный администратор за студента';

-- ============================================================================
-- 2. Add application_form to document_type enum
-- ============================================================================

DO $$ BEGIN
  ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'application_form';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- 3. Add new notification types
-- ============================================================================

DO $$ BEGIN
  ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'document_upload';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'student_activity';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- 4. Add admission to notification_entity_type
-- ============================================================================

DO $$ BEGIN
  ALTER TYPE public.notification_entity_type ADD VALUE IF NOT EXISTS 'admission';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE public.notification_entity_type ADD VALUE IF NOT EXISTS 'document';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- 5. Update homework notification trigger -> responsible admin only
-- ============================================================================

CREATE OR REPLACE FUNCTION notify_admins_homework_upload()
RETURNS TRIGGER AS $$
DECLARE
  target_admin_id UUID;
  student_name TEXT;
  lesson_name TEXT;
  module_name TEXT;
  admin_record RECORD;
BEGIN
  IF NEW.status = 'pending_review' AND (OLD IS NULL OR OLD.status != 'pending_review') THEN
    SELECT CONCAT(first_name, ' ', last_name), responsible_admin_id
      INTO student_name, target_admin_id
    FROM profiles
    WHERE id = NEW.student_id;

    SELECT l.name, m.name INTO lesson_name, module_name
    FROM admission_homework_items hi
    JOIN admission_lessons l ON l.id = hi.lesson_id
    JOIN admission_modules m ON m.id = l.module_id
    WHERE hi.id = NEW.homework_item_id;

    IF target_admin_id IS NOT NULL THEN
      INSERT INTO notifications (user_id, type, title, message)
      VALUES (
        target_admin_id,
        'homework_upload',
        'Новое домашнее задание на проверку',
        CONCAT(
          'Студент ', COALESCE(student_name, 'Неизвестный'),
          ' загрузил ДЗ в уроке "', COALESCE(lesson_name, 'Неизвестный урок'),
          '" (', COALESCE(module_name, 'Модуль'), ')'
        )
      );
    ELSE
      FOR admin_record IN SELECT id FROM profiles WHERE role = 'admin' LOOP
        INSERT INTO notifications (user_id, type, title, message)
        VALUES (
          admin_record.id,
          'homework_upload',
          'Новое домашнее задание на проверку',
          CONCAT(
            'Студент ', COALESCE(student_name, 'Неизвестный'),
            ' загрузил ДЗ в уроке "', COALESCE(lesson_name, 'Неизвестный урок'),
            '" (', COALESCE(module_name, 'Модуль'), ')'
          )
        );
      END LOOP;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 6. Document upload notification trigger (student uploads -> responsible admin)
-- ============================================================================

CREATE OR REPLACE FUNCTION notify_responsible_admin_document_upload()
RETURNS TRIGGER AS $$
DECLARE
  student_role user_role;
  student_name TEXT;
  target_admin_id UUID;
  doc_label TEXT;
  admin_record RECORD;
BEGIN
  SELECT role, CONCAT(first_name, ' ', last_name), responsible_admin_id
    INTO student_role, student_name, target_admin_id
  FROM profiles WHERE id = NEW.user_id;

  IF student_role = 'student' AND NEW.uploaded_by = NEW.user_id THEN
    doc_label := COALESCE(NEW.name, NEW.document_type::TEXT);

    IF target_admin_id IS NOT NULL THEN
      INSERT INTO notifications (user_id, type, entity_type, entity_id, title, message)
      VALUES (
        target_admin_id,
        'document_upload',
        'document',
        NEW.id,
        'Студент загрузил документ',
        CONCAT('Студент ', COALESCE(student_name, 'Неизвестный'), ' загрузил документ: ', doc_label)
      );
    ELSE
      FOR admin_record IN SELECT id FROM profiles WHERE role = 'admin' LOOP
        INSERT INTO notifications (user_id, type, entity_type, entity_id, title, message)
        VALUES (
          admin_record.id,
          'document_upload',
          'document',
          NEW.id,
          'Студент загрузил документ',
          CONCAT('Студент ', COALESCE(student_name, 'Неизвестный'), ' загрузил документ: ', doc_label)
        );
      END LOOP;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_notify_document_upload ON public.documents;
CREATE TRIGGER trigger_notify_document_upload
  AFTER INSERT ON public.documents
  FOR EACH ROW
  EXECUTE FUNCTION notify_responsible_admin_document_upload();

-- ============================================================================
-- 7. RLS: allow students to insert their own documents
-- ============================================================================

DO $$ BEGIN
  CREATE POLICY "Students can insert own documents"
    ON public.documents FOR INSERT
    WITH CHECK ((select auth.uid()) = user_id);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Students can delete own documents"
    ON public.documents FOR DELETE
    USING ((select auth.uid()) = user_id);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Storage: allow students to upload to their own folder in documents bucket
DO $$ BEGIN
  CREATE POLICY "Students can upload own documents storage"
    ON storage.objects FOR INSERT
    WITH CHECK (
      bucket_id = 'documents'
      AND (storage.foldername(name))[1] = (select auth.uid())::text
    );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Students can delete own documents storage"
    ON storage.objects FOR DELETE
    USING (
      bucket_id = 'documents'
      AND (storage.foldername(name))[1] = (select auth.uid())::text
    );
EXCEPTION WHEN duplicate_object THEN null;
END $$;
