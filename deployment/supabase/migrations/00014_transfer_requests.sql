-- Transfer requests table for student transportation requests

CREATE TABLE IF NOT EXISTS public.transfer_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  from_location TEXT,
  to_location TEXT,
  preferred_date DATE,
  passengers INTEGER DEFAULT 1,
  comment TEXT,
  status TEXT DEFAULT 'pending',
  enabled_for_student BOOLEAN DEFAULT false,
  university_id UUID REFERENCES public.universities(id) ON DELETE SET NULL,
  university_city TEXT,
  attachment_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.transfer_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$ BEGIN
  CREATE POLICY "Users can view their own transfer requests"
  ON public.transfer_requests
  FOR SELECT
  USING ((select auth.uid()) = student_id);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can create transfer requests"
  ON public.transfer_requests
  FOR INSERT
  WITH CHECK ((select auth.uid()) = student_id);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can manage transfer requests"
  ON public.transfer_requests
  FOR ALL
  USING (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_transfer_requests_updated_at ON public.transfer_requests;
CREATE TRIGGER update_transfer_requests_updated_at
  BEFORE UPDATE ON public.transfer_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_transfer_requests_student_id ON public.transfer_requests(student_id);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_university_id ON public.transfer_requests(university_id);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_status ON public.transfer_requests(status);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_created_at ON public.transfer_requests(created_at DESC);

COMMENT ON COLUMN public.transfer_requests.university_id IS 'Reference to the university for transfer';
COMMENT ON COLUMN public.transfer_requests.university_city IS 'City of the university for transfer';
COMMENT ON COLUMN public.transfer_requests.attachment_url IS 'URL of attached file (ticket, passport, etc.)';
