-- Trigger to notify students when admin reviews their homework
-- Creates notification when homework status changes to 'approved' or 'needs_revision'

-- Add homework_review to notification_type enum
DO $$ BEGIN
  ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'homework_review';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Function to create notification for student about homework review
CREATE OR REPLACE FUNCTION notify_student_homework_review()
RETURNS TRIGGER AS $$
DECLARE
  lesson_name TEXT;
  module_name TEXT;
  notification_title TEXT;
  notification_message TEXT;
BEGIN
  IF (NEW.status IN ('approved', 'needs_revision'))
     AND (OLD IS NULL OR OLD.status != NEW.status) THEN

    SELECT l.name, m.name INTO lesson_name, module_name
    FROM admission_homework_items hi
    JOIN admission_lessons l ON l.id = hi.lesson_id
    JOIN admission_modules m ON m.id = l.module_id
    WHERE hi.id = NEW.homework_item_id;

    IF NEW.status = 'approved' THEN
      notification_title := 'Домашнее задание принято';
      notification_message := CONCAT(
        'Ваше домашнее задание в уроке "', COALESCE(lesson_name, 'Урок'),
        '" (', COALESCE(module_name, 'Модуль'), ') принято.'
      );
    ELSE
      notification_title := 'Домашнее задание на доработке';
      notification_message := CONCAT(
        'Ваше домашнее задание в уроке "', COALESCE(lesson_name, 'Урок'),
        '" (', COALESCE(module_name, 'Модуль'), ') требует доработки.'
      );
      IF NEW.admin_comment IS NOT NULL AND NEW.admin_comment != '' THEN
        notification_message := notification_message || ' Комментарий: ' || NEW.admin_comment;
      END IF;
    END IF;

    INSERT INTO notifications (
      user_id,
      type,
      entity_type,
      title,
      message
    ) VALUES (
      NEW.student_id,
      'homework_review',
      'admission',
      notification_title,
      notification_message
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_notify_student_homework_review ON student_homework_submissions;
CREATE TRIGGER trigger_notify_student_homework_review
  AFTER UPDATE ON student_homework_submissions
  FOR EACH ROW
  EXECUTE FUNCTION notify_student_homework_review();
