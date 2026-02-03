-- Storage buckets and policies for Admission feature
-- Creates 'homework' bucket for student homework submissions
-- Creates 'materials' bucket for lesson materials

-- ============================================================================
-- CREATE STORAGE BUCKETS
-- ============================================================================

-- Create 'homework' bucket (private) - for student homework submissions
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'homework',
  'homework',
  false, -- private bucket
  52428800, -- 50MB limit
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'application/zip',
    'application/x-rar-compressed',
    'application/x-7z-compressed'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'application/zip',
    'application/x-rar-compressed',
    'application/x-7z-compressed'
  ];

-- Create 'materials' bucket (private) - for lesson materials
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'materials',
  'materials',
  false, -- private bucket
  104857600, -- 100MB limit
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'application/zip',
    'application/x-rar-compressed',
    'video/mp4',
    'video/quicktime',
    'audio/mpeg',
    'audio/mp3'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 104857600,
  allowed_mime_types = ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'application/zip',
    'application/x-rar-compressed',
    'video/mp4',
    'video/quicktime',
    'audio/mpeg',
    'audio/mp3'
  ];

-- ============================================================================
-- STORAGE POLICIES FOR 'homework' BUCKET
-- ============================================================================

-- Students can upload their own homework
DO $$ BEGIN
  CREATE POLICY "Students can upload own homework"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'homework'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Students can view their own homework
DO $$ BEGIN
  CREATE POLICY "Students can view own homework"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'homework'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Students can update their own homework (replace files)
DO $$ BEGIN
  CREATE POLICY "Students can update own homework"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'homework'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Students can delete their own homework
DO $$ BEGIN
  CREATE POLICY "Students can delete own homework"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'homework'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Admins can view all homework
DO $$ BEGIN
  CREATE POLICY "Admins can view all homework"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'homework'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Admins can delete any homework
DO $$ BEGIN
  CREATE POLICY "Admins can delete any homework"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'homework'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- STORAGE POLICIES FOR 'materials' BUCKET
-- ============================================================================

-- Everyone authenticated can view materials
DO $$ BEGIN
  CREATE POLICY "Authenticated users can view materials"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'materials'
    AND auth.role() = 'authenticated'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Admins can upload materials
DO $$ BEGIN
  CREATE POLICY "Admins can upload materials"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'materials'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Admins can update materials
DO $$ BEGIN
  CREATE POLICY "Admins can update materials"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'materials'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Admins can delete materials
DO $$ BEGIN
  CREATE POLICY "Admins can delete materials"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'materials'
    AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;
