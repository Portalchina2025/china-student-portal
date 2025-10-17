-- Migration: Add metadata fields to useful_files table
-- Description: Adds mime_type and uploaded_by fields for better file tracking

-- Add mime_type column (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'useful_files'
    AND column_name = 'mime_type'
  ) THEN
    ALTER TABLE public.useful_files ADD COLUMN mime_type TEXT;
  END IF;
END $$;

-- Add uploaded_by column (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'useful_files'
    AND column_name = 'uploaded_by'
  ) THEN
    ALTER TABLE public.useful_files ADD COLUMN uploaded_by UUID REFERENCES public.profiles(id);
  END IF;
END $$;

-- Update existing records with default values
UPDATE public.useful_files
SET mime_type = COALESCE(file_type, 'application/pdf')
WHERE mime_type IS NULL;

-- Add comment for documentation
COMMENT ON COLUMN public.useful_files.mime_type IS 'MIME type of the file (e.g., application/pdf, image/jpeg)';
COMMENT ON COLUMN public.useful_files.uploaded_by IS 'Admin user who uploaded the file';

-- Create index on uploaded_by for better query performance
CREATE INDEX IF NOT EXISTS idx_useful_files_uploaded_by ON public.useful_files(uploaded_by);

-- Add is_active column for soft deletes (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'useful_files'
    AND column_name = 'is_active'
  ) THEN
    ALTER TABLE public.useful_files ADD COLUMN is_active BOOLEAN DEFAULT true;
  END IF;
END $$;

-- Update existing records
UPDATE public.useful_files SET is_active = true WHERE is_active IS NULL;

COMMENT ON COLUMN public.useful_files.is_active IS 'Whether the file is active and visible to students';
