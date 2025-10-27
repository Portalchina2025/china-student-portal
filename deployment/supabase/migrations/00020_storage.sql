-- Storage buckets and policies for Supabase Storage (S3 backend)

-- ============================================================================
-- CREATE STORAGE BUCKETS
-- ============================================================================

-- Create 'documents' bucket (private) if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  false, -- private bucket
  20971520, -- 20MB limit
  ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

-- Create 'useful-files' bucket (public) if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'useful-files',
  'useful-files',
  true, -- public bucket for reading
  20971520, -- 20MB limit
  ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 20971520,
  allowed_mime_types = ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

-- ============================================================================
-- STORAGE POLICIES FOR 'documents' BUCKET
-- ============================================================================

DO $$ BEGIN
  CREATE POLICY "Students can view their own documents"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can view all documents"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'documents'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can upload documents"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'documents'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can update documents storage"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'documents'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can delete documents storage"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'documents'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- STORAGE POLICIES FOR 'useful-files' BUCKET
-- ============================================================================

DO $$ BEGIN
  CREATE POLICY "Everyone can view useful files storage"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'useful-files');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can upload useful files storage"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'useful-files'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can update useful files storage"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'useful-files'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can delete useful files storage"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'useful-files'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;
