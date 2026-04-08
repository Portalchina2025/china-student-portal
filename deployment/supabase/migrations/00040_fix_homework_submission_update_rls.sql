-- Fix student resubmission flow for homework submissions.
-- Previous UPDATE policy reused USING as WITH CHECK, which blocked
-- transitions from needs_revision -> pending_review.

DROP POLICY IF EXISTS "Students can update own submissions" ON public.student_homework_submissions;

CREATE POLICY "Students can update own submissions" ON public.student_homework_submissions
  FOR UPDATE
  USING (
    student_id = auth.uid()
    AND status IN ('not_uploaded', 'needs_revision')
  )
  WITH CHECK (
    student_id = auth.uid()
    AND status IN ('not_uploaded', 'pending_review')
    AND admin_comment IS NULL
    AND reviewed_at IS NULL
    AND reviewed_by IS NULL
  );
