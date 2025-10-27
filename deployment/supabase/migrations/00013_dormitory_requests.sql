-- Dormitory requests table for student housing applications

CREATE TABLE IF NOT EXISTS public.dormitory_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  university_id UUID REFERENCES public.universities(id) ON DELETE SET NULL,
  room_type TEXT,
  comment TEXT,
  status TEXT DEFAULT 'pending',
  enabled_for_student BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.dormitory_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$ BEGIN
  CREATE POLICY "Users can view their own dormitory requests"
  ON public.dormitory_requests
  FOR SELECT
  USING ((select auth.uid()) = student_id);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can create dormitory requests"
  ON public.dormitory_requests
  FOR INSERT
  WITH CHECK ((select auth.uid()) = student_id);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can manage dormitory requests"
  ON public.dormitory_requests
  FOR ALL
  USING (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_dormitory_requests_updated_at ON public.dormitory_requests;
CREATE TRIGGER update_dormitory_requests_updated_at
  BEFORE UPDATE ON public.dormitory_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_dormitory_requests_student_id ON public.dormitory_requests(student_id);
CREATE INDEX IF NOT EXISTS idx_dormitory_requests_university_id ON public.dormitory_requests(university_id);
CREATE INDEX IF NOT EXISTS idx_dormitory_requests_status ON public.dormitory_requests(status);
CREATE INDEX IF NOT EXISTS idx_dormitory_requests_created_at ON public.dormitory_requests(created_at DESC);
