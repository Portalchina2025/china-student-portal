-- Trigger to notify admins when student uploads homework
-- Creates notification when homework status changes to 'pending_review'

-- Add homework_upload to notification_type enum
DO $$ BEGIN
  ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'homework_upload';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Function to create notification for admins about homework upload
CREATE OR REPLACE FUNCTION notify_admins_homework_upload()
RETURNS TRIGGER AS $$
DECLARE
  admin_record RECORD;
  student_name TEXT;
  lesson_name TEXT;
  module_name TEXT;
BEGIN
  -- Only trigger when status changes to pending_review
  IF NEW.status = 'pending_review' AND (OLD IS NULL OR OLD.status != 'pending_review') THEN
    -- Get student name
    SELECT CONCAT(first_name, ' ', last_name) INTO student_name
    FROM profiles
    WHERE id = NEW.student_id;

    -- Get lesson and module info
    SELECT l.name, m.name INTO lesson_name, module_name
    FROM admission_homework_items hi
    JOIN admission_lessons l ON l.id = hi.lesson_id
    JOIN admission_modules m ON m.id = l.module_id
    WHERE hi.id = NEW.homework_item_id;

    -- Create notification for each admin
    FOR admin_record IN
      SELECT id FROM profiles WHERE role = 'admin'
    LOOP
      INSERT INTO notifications (
        user_id,
        type,
        title,
        message
      ) VALUES (
        admin_record.id,
        'homework_upload',
        'Новое домашнее задание на проверку',
        CONCAT(
          'Студент ', COALESCE(student_name, 'Неизвестный'),
          ' загрузил домашнее задание в уроке "', COALESCE(lesson_name, 'Неизвестный урок'),
          '" (', COALESCE(module_name, 'Модуль'), ')'
        )
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_notify_admins_homework_upload ON student_homework_submissions;
CREATE TRIGGER trigger_notify_admins_homework_upload
  AFTER INSERT OR UPDATE ON student_homework_submissions
  FOR EACH ROW
  EXECUTE FUNCTION notify_admins_homework_upload();
