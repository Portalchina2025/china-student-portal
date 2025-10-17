-- Useful files table: Public files for students (guides, PDFs, etc.)
-- Target state with all fields

CREATE TABLE IF NOT EXISTS public.useful_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  s3_key TEXT NOT NULL,
  s3_bucket TEXT NOT NULL,
  file_size BIGINT,
  file_type TEXT,
  mime_type TEXT,
  downloads INTEGER DEFAULT 0,
  is_important BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  uploaded_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.useful_files ENABLE ROW LEVEL SECURITY;

-- RLS Policies (Students: read active files only, Admins: full access)
CREATE POLICY "Students can view active useful files" ON public.useful_files
  FOR SELECT
  USING (is_active = true OR public.is_admin(auth.uid()));

CREATE POLICY "Admins can insert useful files" ON public.useful_files
  FOR INSERT
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Admins can update useful files" ON public.useful_files
  FOR UPDATE
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Admins can delete useful files" ON public.useful_files
  FOR DELETE
  USING (public.is_admin(auth.uid()));

-- Trigger for updated_at
CREATE TRIGGER update_useful_files_updated_at
  BEFORE UPDATE ON public.useful_files
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_useful_files_uploaded_by ON public.useful_files(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_useful_files_category ON public.useful_files(category);
CREATE INDEX IF NOT EXISTS idx_useful_files_is_active ON public.useful_files(is_active);
