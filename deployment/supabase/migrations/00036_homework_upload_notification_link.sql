-- Add link and entity_type to homework upload notification for admin navigation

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
      INSERT INTO notifications (user_id, type, entity_type, entity_id, title, message, link)
      VALUES (
        target_admin_id,
        'homework_upload',
        'admission',
        NEW.id,
        'Новое домашнее задание на проверку',
        CONCAT(
          'Студент ', COALESCE(student_name, 'Неизвестный'),
          ' загрузил ДЗ в уроке "', COALESCE(lesson_name, 'Неизвестный урок'),
          '" (', COALESCE(module_name, 'Модуль'), ')'
        ),
        '/admin/admission'
      );
    ELSE
      FOR admin_record IN SELECT id FROM profiles WHERE role = 'admin' LOOP
        INSERT INTO notifications (user_id, type, entity_type, entity_id, title, message, link)
        VALUES (
          admin_record.id,
          'homework_upload',
          'admission',
          NEW.id,
          'Новое домашнее задание на проверку',
          CONCAT(
            'Студент ', COALESCE(student_name, 'Неизвестный'),
            ' загрузил ДЗ в уроке "', COALESCE(lesson_name, 'Неизвестный урок'),
            '" (', COALESCE(module_name, 'Модуль'), ')'
          ),
          '/admin/admission'
        );
      END LOOP;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
