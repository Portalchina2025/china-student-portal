-- Allow admins to upload homework files for students
-- When admin views student's LK and uploads homework, path is studentId/...
-- Students policy requires first folder = auth.uid(), so admin upload fails without this

DO $$ BEGIN
  CREATE POLICY "Admins can upload homework"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'homework'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;
