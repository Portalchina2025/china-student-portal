-- Migration: Create storage buckets and policies
-- Description: Creates Supabase Storage buckets and sets up access policies
--              for documents (private) and useful-files (public)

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

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Students can view their own documents" ON storage.objects;
DROP POLICY IF EXISTS "Admins can view all documents" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload documents" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update documents" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete documents" ON storage.objects;

-- Students can SELECT (download) only their own documents
-- File path structure: documents/{user_id}/{filename}
CREATE POLICY "Students can view their own documents" ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admins can SELECT all documents
CREATE POLICY "Admins can view all documents" ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'documents'
    AND public.is_admin(auth.uid())
  );

-- Admins can INSERT documents
CREATE POLICY "Admins can upload documents" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'documents'
    AND public.is_admin(auth.uid())
  );

-- Admins can UPDATE documents
CREATE POLICY "Admins can update documents" ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'documents'
    AND public.is_admin(auth.uid())
  );

-- Admins can DELETE documents
CREATE POLICY "Admins can delete documents" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'documents'
    AND public.is_admin(auth.uid())
  );

-- ============================================================================
-- STORAGE POLICIES FOR 'useful-files' BUCKET
-- ============================================================================

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Everyone can view useful files" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload useful files" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update useful files" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete useful files" ON storage.objects;

-- Everyone (including students) can SELECT (download) useful files
CREATE POLICY "Everyone can view useful files" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'useful-files');

-- Admins can INSERT useful files
CREATE POLICY "Admins can upload useful files" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'useful-files'
    AND public.is_admin(auth.uid())
  );

-- Admins can UPDATE useful files
CREATE POLICY "Admins can update useful files" ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'useful-files'
    AND public.is_admin(auth.uid())
  );

-- Admins can DELETE useful files
CREATE POLICY "Admins can delete useful files" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'useful-files'
    AND public.is_admin(auth.uid())
  );

-- ============================================================================
-- HELPER COMMENTS
-- ============================================================================

COMMENT ON POLICY "Students can view their own documents" ON storage.objects IS 'Students can download only their own documents from documents bucket';
COMMENT ON POLICY "Admins can view all documents" ON storage.objects IS 'Admins can download all documents from documents bucket';
COMMENT ON POLICY "Everyone can view useful files" ON storage.objects IS 'All users can download files from useful-files bucket';
COMMENT ON POLICY "Admins can upload documents" ON storage.objects IS 'Only admins can upload documents for students';
COMMENT ON POLICY "Admins can upload useful files" ON storage.objects IS 'Only admins can upload useful files';
