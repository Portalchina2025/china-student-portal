-- История проверок ДЗ: дата, статус, комментарий, кто проверил
-- Позволяет админу видеть все прошлые проверки и комментарии

CREATE TABLE IF NOT EXISTS homework_review_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES student_homework_submissions(id) ON DELETE CASCADE,
  from_status homework_status,
  to_status homework_status NOT NULL,
  admin_comment TEXT,
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_homework_review_history_submission ON homework_review_history(submission_id);
CREATE INDEX IF NOT EXISTS idx_homework_review_history_reviewed_at ON homework_review_history(reviewed_at DESC);

ALTER TABLE homework_review_history ENABLE ROW LEVEL SECURITY;

-- Только админы видят историю
CREATE POLICY "Admins can view review history"
  ON homework_review_history FOR SELECT
  USING (public.is_admin((select auth.uid())));

-- Триггер: при смене статуса на approved/needs_revision — записать в историю
CREATE OR REPLACE FUNCTION log_homework_review_history()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IN ('approved', 'needs_revision')
     AND (OLD IS NULL OR OLD.status != NEW.status) THEN
    INSERT INTO homework_review_history (
      submission_id,
      from_status,
      to_status,
      admin_comment,
      reviewed_by,
      reviewed_at
    ) VALUES (
      NEW.id,
      OLD.status,
      NEW.status,
      NEW.admin_comment,
      NEW.reviewed_by,
      COALESCE(NEW.reviewed_at, NOW())
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_log_homework_review_history ON student_homework_submissions;
CREATE TRIGGER trigger_log_homework_review_history
  AFTER UPDATE ON student_homework_submissions
  FOR EACH ROW
  EXECUTE FUNCTION log_homework_review_history();
