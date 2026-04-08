CREATE OR REPLACE FUNCTION notify_admin_assigned_responsible()
RETURNS TRIGGER AS $$
DECLARE
  student_name TEXT;
BEGIN
  IF NEW.responsible_admin_id IS NOT NULL
    AND NEW.responsible_admin_id IS DISTINCT FROM OLD.responsible_admin_id
    AND NEW.responsible_admin_id != (SELECT auth.uid())
  THEN
    student_name := CONCAT(NEW.first_name, ' ', NEW.last_name);

    INSERT INTO notifications (user_id, type, title, message)
    VALUES (
      NEW.responsible_admin_id,
      'student_activity',
      'Вы назначены ответственным',
      CONCAT('Вы назначены ответственным за студента ', COALESCE(student_name, 'Неизвестный'))
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_notify_admin_assigned ON public.profiles;
CREATE TRIGGER trigger_notify_admin_assigned
  AFTER UPDATE OF responsible_admin_id ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION notify_admin_assigned_responsible();
