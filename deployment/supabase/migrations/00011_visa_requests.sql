-- Visa requests table for student visa applications

CREATE TABLE IF NOT EXISTS public.visa_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  visa_type TEXT DEFAULT 'X1',
  city TEXT,
  preferred_date DATE,
  status TEXT DEFAULT 'pending',
  current_step INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.visa_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$ BEGIN
  CREATE POLICY "Users can view their own visa requests"
  ON public.visa_requests
  FOR SELECT
  USING ((select auth.uid()) = student_id);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can create visa requests"
  ON public.visa_requests
  FOR INSERT
  WITH CHECK ((select auth.uid()) = student_id);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can manage all visa requests"
  ON public.visa_requests
  FOR ALL
  USING (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_visa_requests_updated_at ON public.visa_requests;
CREATE TRIGGER update_visa_requests_updated_at
  BEFORE UPDATE ON public.visa_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_visa_requests_student_id ON public.visa_requests(student_id);
CREATE INDEX IF NOT EXISTS idx_visa_requests_status ON public.visa_requests(status);
CREATE INDEX IF NOT EXISTS idx_visa_requests_current_step ON public.visa_requests(current_step);
CREATE INDEX IF NOT EXISTS idx_visa_requests_created_at ON public.visa_requests(created_at DESC);
