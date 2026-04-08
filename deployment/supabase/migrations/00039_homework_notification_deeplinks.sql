-- Add deep links for homework notifications

CREATE OR REPLACE FUNCTION public.notify_student_homework_review()
RETURNS TRIGGER AS $$
DECLARE
  lesson_id UUID;
  lesson_name TEXT;
  module_name TEXT;
  notification_title TEXT;
  notification_message TEXT;
  notification_link TEXT;
BEGIN
  IF (NEW.status IN ('approved', 'needs_revision'))
     AND (OLD IS NULL OR OLD.status != NEW.status) THEN

    SELECT l.id, l.name, m.name
      INTO lesson_id, lesson_name, module_name
    FROM public.admission_homework_items hi
    JOIN public.admission_lessons l ON l.id = hi.lesson_id
    JOIN public.admission_modules m ON m.id = l.module_id
    WHERE hi.id = NEW.homework_item_id;

    notification_link := FORMAT(
      '/admission?lessonId=%s&homeworkItemId=%s&focus=homework',
      lesson_id,
      NEW.homework_item_id
    );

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

    INSERT INTO public.notifications (
      user_id,
      type,
      entity_type,
      entity_id,
      title,
      message,
      link
    ) VALUES (
      NEW.student_id,
      'homework_review',
      'admission',
      NEW.homework_item_id,
      notification_title,
      notification_message,
      notification_link
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.notify_admins_homework_upload()
RETURNS TRIGGER AS $$
DECLARE
  target_admin_id UUID;
  student_name TEXT;
  lesson_name TEXT;
  module_name TEXT;
  notification_link TEXT;
  admin_record RECORD;
BEGIN
  IF NEW.status = 'pending_review' AND (OLD IS NULL OR OLD.status != 'pending_review') THEN
    SELECT CONCAT(first_name, ' ', last_name), responsible_admin_id
      INTO student_name, target_admin_id
    FROM public.profiles
    WHERE id = NEW.student_id;

    SELECT l.name, m.name
      INTO lesson_name, module_name
    FROM public.admission_homework_items hi
    JOIN public.admission_lessons l ON l.id = hi.lesson_id
    JOIN public.admission_modules m ON m.id = l.module_id
    WHERE hi.id = NEW.homework_item_id;

    notification_link := FORMAT(
      '/admin/admission?tab=homework&status=pending_review&submissionId=%s',
      NEW.id
    );

    IF target_admin_id IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, type, entity_type, entity_id, title, message, link)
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
        notification_link
      );
    ELSE
      FOR admin_record IN SELECT id FROM public.profiles WHERE role = 'admin' LOOP
        INSERT INTO public.notifications (user_id, type, entity_type, entity_id, title, message, link)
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
          notification_link
        );
      END LOOP;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

UPDATE public.notifications
SET link = FORMAT(
  '/admin/admission?tab=homework&status=pending_review&submissionId=%s',
  entity_id
)
WHERE type = 'homework_upload'
  AND entity_id IS NOT NULL;

UPDATE public.notifications notifications
SET link = FORMAT(
  '/admission?lessonId=%s&homeworkItemId=%s&focus=homework',
  items.lesson_id,
  notifications.entity_id
)
FROM public.admission_homework_items items
WHERE notifications.type = 'homework_review'
  AND notifications.entity_id = items.id;
