-- Notify student when responsible admin is assigned to them
-- Student sees notification in bell: "Вам назначен ответственный администратор"

DO $$ BEGIN
  ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'responsible_assigned';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE OR REPLACE FUNCTION notify_admin_assigned_responsible()
RETURNS TRIGGER AS $$
DECLARE
  student_name TEXT;
  admin_name TEXT;
BEGIN
  IF NEW.responsible_admin_id IS NOT NULL
    AND NEW.responsible_admin_id IS DISTINCT FROM OLD.responsible_admin_id
  THEN
    student_name := CONCAT(NEW.first_name, ' ', NEW.last_name);

    -- Notify admin (if not self-assignment)
    IF NEW.responsible_admin_id != (SELECT auth.uid()) THEN
      INSERT INTO notifications (user_id, type, title, message)
      VALUES (
        NEW.responsible_admin_id,
        'student_activity',
        'Вы назначены ответственным',
        CONCAT('Вы назначены ответственным за студента ', COALESCE(student_name, 'Неизвестный'))
      );
    END IF;

    -- Notify student in bell
    SELECT CONCAT(first_name, ' ', last_name) INTO admin_name
    FROM profiles WHERE id = NEW.responsible_admin_id;

    INSERT INTO notifications (user_id, type, title, message, link)
    VALUES (
      NEW.id,
      'responsible_assigned',
      'Вам назначен ответственный администратор',
      CONCAT('Вашим ответственным администратором назначен: ', COALESCE(admin_name, 'Администратор')),
      '/profile'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
