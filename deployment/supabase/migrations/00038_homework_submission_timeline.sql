-- Timeline of homework events for student/admin UX and deep links

CREATE TABLE IF NOT EXISTS public.homework_submission_timeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.student_homework_submissions(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id),
  actor_role public.user_role,
  event_type TEXT NOT NULL CHECK (
    event_type IN ('submitted', 'resubmitted', 'removed', 'approved', 'needs_revision')
  ),
  from_status public.homework_status,
  to_status public.homework_status,
  admin_comment TEXT,
  file_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_homework_submission_timeline_submission
  ON public.homework_submission_timeline(submission_id, created_at);

CREATE INDEX IF NOT EXISTS idx_homework_submission_timeline_created_at
  ON public.homework_submission_timeline(created_at DESC);

ALTER TABLE public.homework_submission_timeline ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Students and admins can view homework timeline"
  ON public.homework_submission_timeline
  FOR SELECT
  USING (
    public.is_admin((select auth.uid()))
    OR EXISTS (
      SELECT 1
      FROM public.student_homework_submissions submissions
      WHERE submissions.id = homework_submission_timeline.submission_id
        AND submissions.student_id = (select auth.uid())
    )
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Students can insert own homework timeline events"
  ON public.homework_submission_timeline
  FOR INSERT
  WITH CHECK (
    actor_id = (select auth.uid())
    AND actor_role = 'student'
    AND event_type IN ('submitted', 'resubmitted', 'removed')
    AND EXISTS (
      SELECT 1
      FROM public.student_homework_submissions submissions
      WHERE submissions.id = homework_submission_timeline.submission_id
        AND submissions.student_id = (select auth.uid())
    )
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can insert homework timeline events"
  ON public.homework_submission_timeline
  FOR INSERT
  WITH CHECK (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

CREATE OR REPLACE FUNCTION public.log_homework_review_timeline()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'pending_review'
     AND (OLD IS NULL OR OLD.status != NEW.status) THEN
    INSERT INTO public.homework_submission_timeline (
      submission_id,
      actor_id,
      actor_role,
      event_type,
      from_status,
      to_status,
      admin_comment,
      file_name,
      created_at
    ) VALUES (
      NEW.id,
      NEW.student_id,
      'student',
      CASE
        WHEN OLD.status IN ('needs_revision', 'approved') THEN 'resubmitted'
        ELSE 'submitted'
      END,
      OLD.status,
      NEW.status,
      NULL,
      NEW.file_name,
      COALESCE(NEW.submitted_at, NEW.updated_at, NOW())
    );
  ELSIF NEW.status = 'not_uploaded'
     AND OLD.status IS NOT NULL
     AND OLD.status != 'not_uploaded' THEN
    INSERT INTO public.homework_submission_timeline (
      submission_id,
      actor_id,
      actor_role,
      event_type,
      from_status,
      to_status,
      admin_comment,
      file_name,
      created_at
    ) VALUES (
      NEW.id,
      NEW.student_id,
      'student',
      'removed',
      OLD.status,
      NEW.status,
      NULL,
      OLD.file_name,
      COALESCE(NEW.updated_at, NOW())
    );
  ELSIF NEW.status IN ('approved', 'needs_revision')
     AND (OLD IS NULL OR OLD.status != NEW.status) THEN
    INSERT INTO public.homework_submission_timeline (
      submission_id,
      actor_id,
      actor_role,
      event_type,
      from_status,
      to_status,
      admin_comment,
      file_name,
      created_at
    ) VALUES (
      NEW.id,
      NEW.reviewed_by,
      'admin',
      NEW.status::TEXT,
      OLD.status,
      NEW.status,
      NEW.admin_comment,
      NEW.file_name,
      COALESCE(NEW.reviewed_at, NOW())
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_log_homework_review_timeline ON public.student_homework_submissions;
CREATE TRIGGER trigger_log_homework_review_timeline
  AFTER UPDATE ON public.student_homework_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.log_homework_review_timeline();

-- Backfill one submission event per current submission so history is visible immediately.
INSERT INTO public.homework_submission_timeline (
  submission_id,
  actor_id,
  actor_role,
  event_type,
  from_status,
  to_status,
  admin_comment,
  file_name,
  created_at
)
SELECT
  submissions.id,
  submissions.student_id,
  'student',
  'submitted',
  NULL,
  'pending_review',
  NULL,
  submissions.file_name,
  submissions.submitted_at
FROM public.student_homework_submissions submissions
WHERE submissions.submitted_at IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM public.homework_submission_timeline timeline
    WHERE timeline.submission_id = submissions.id
      AND timeline.event_type IN ('submitted', 'resubmitted')
  );

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'homework_review_history'
  ) THEN
    INSERT INTO public.homework_submission_timeline (
      submission_id,
      actor_id,
      actor_role,
      event_type,
      from_status,
      to_status,
      admin_comment,
      file_name,
      created_at
    )
    SELECT
      history.submission_id,
      history.reviewed_by,
      'admin',
      history.to_status::TEXT,
      history.from_status,
      history.to_status,
      history.admin_comment,
      submissions.file_name,
      history.reviewed_at
    FROM public.homework_review_history history
    JOIN public.student_homework_submissions submissions
      ON submissions.id = history.submission_id
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.homework_submission_timeline timeline
      WHERE timeline.submission_id = history.submission_id
        AND timeline.event_type = history.to_status::TEXT
        AND timeline.created_at = history.reviewed_at
    );
  ELSE
    INSERT INTO public.homework_submission_timeline (
      submission_id,
      actor_id,
      actor_role,
      event_type,
      from_status,
      to_status,
      admin_comment,
      file_name,
      created_at
    )
    SELECT
      submissions.id,
      submissions.reviewed_by,
      'admin',
      submissions.status::TEXT,
      NULL,
      submissions.status,
      submissions.admin_comment,
      submissions.file_name,
      submissions.reviewed_at
    FROM public.student_homework_submissions submissions
    WHERE submissions.reviewed_at IS NOT NULL
      AND submissions.status IN ('approved', 'needs_revision')
      AND NOT EXISTS (
        SELECT 1
        FROM public.homework_submission_timeline timeline
        WHERE timeline.submission_id = submissions.id
          AND timeline.event_type = submissions.status::TEXT
      );
  END IF;
END $$;
