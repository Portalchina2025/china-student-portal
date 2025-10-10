-- Migration: Update RLS policies for file-related tables
-- Description: Implements proper access control for students and admins
--              Students: read-only access (no upload/delete)
--              Admins: full access

-- ============================================================================
-- DOCUMENTS TABLE POLICIES
-- ============================================================================

-- Drop existing policies that allow students to insert documents
DROP POLICY IF EXISTS "Users can insert their own documents" ON public.documents;

-- Students can only SELECT their own documents (no INSERT/UPDATE/DELETE)
-- The existing "Users can view their own documents" policy already handles SELECT
-- We just need to ensure there are no INSERT policies for students

-- Verify: Admins can manage all documents (existing policy handles this via "Admins can insert any documents")
-- Add UPDATE and DELETE policies for admins if they don't exist

DO $$
BEGIN
  -- Admin UPDATE policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
    AND tablename = 'documents'
    AND policyname = 'Admins can update documents'
  ) THEN
    CREATE POLICY "Admins can update documents" ON public.documents
      FOR UPDATE
      USING (public.is_admin(auth.uid()));
  END IF;

  -- Admin DELETE policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
    AND tablename = 'documents'
    AND policyname = 'Admins can delete documents'
  ) THEN
    CREATE POLICY "Admins can delete documents" ON public.documents
      FOR DELETE
      USING (public.is_admin(auth.uid()));
  END IF;
END $$;

-- ============================================================================
-- USEFUL_FILES TABLE POLICIES
-- ============================================================================

-- Update the existing SELECT policy to only show active files to students
DROP POLICY IF EXISTS "Everyone can view useful files" ON public.useful_files;

-- Students can only SELECT active files (no INSERT/UPDATE/DELETE)
CREATE POLICY "Students can view active useful files" ON public.useful_files
  FOR SELECT
  USING (
    is_active = true
    OR public.is_admin(auth.uid())
  );

-- Ensure admins have full access (existing policy "Admins can manage useful files" should cover this)
-- But let's be explicit and create separate policies for better control

DO $$
BEGIN
  -- Admin INSERT policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
    AND tablename = 'useful_files'
    AND policyname = 'Admins can insert useful files'
  ) THEN
    CREATE POLICY "Admins can insert useful files" ON public.useful_files
      FOR INSERT
      WITH CHECK (public.is_admin(auth.uid()));
  END IF;

  -- Admin UPDATE policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
    AND tablename = 'useful_files'
    AND policyname = 'Admins can update useful files'
  ) THEN
    CREATE POLICY "Admins can update useful files" ON public.useful_files
      FOR UPDATE
      USING (public.is_admin(auth.uid()));
  END IF;

  -- Admin DELETE policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
    AND tablename = 'useful_files'
    AND policyname = 'Admins can delete useful files'
  ) THEN
    CREATE POLICY "Admins can delete useful files" ON public.useful_files
      FOR DELETE
      USING (public.is_admin(auth.uid()));
  END IF;
END $$;

-- ============================================================================
-- VISA_INFO TABLE POLICIES
-- ============================================================================

-- Current policies are correct:
-- - "Everyone can view visa info" - allows SELECT for all
-- - "Admins can manage visa info" - allows ALL for admins
-- No changes needed

-- ============================================================================
-- CURRENCY_EXCHANGE_INFO TABLE POLICIES
-- ============================================================================

-- Current policies are correct:
-- - "Everyone can view currency info" - allows SELECT for all
-- - "Admins can manage currency info" - allows ALL for admins
-- No changes needed

-- Add comments for documentation
COMMENT ON POLICY "Students can view active useful files" ON public.useful_files IS 'Students can only view active useful files, admins can view all';
COMMENT ON POLICY "Admins can update documents" ON public.documents IS 'Only admins can update document metadata';
COMMENT ON POLICY "Admins can delete documents" ON public.documents IS 'Only admins can delete documents';
