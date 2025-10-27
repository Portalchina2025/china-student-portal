-- Partnership requests table for referral program

CREATE TABLE IF NOT EXISTS public.partnership_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT,
  email TEXT,
  phone TEXT,
  city TEXT,
  telegram TEXT,
  instagram TEXT,
  tiktok TEXT,
  other_social TEXT,
  comment TEXT,
  status TEXT DEFAULT 'pending',
  friend_telegram TEXT,
  friend_phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.partnership_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$ BEGIN
  CREATE POLICY "Users can create partnership requests"
  ON public.partnership_requests
  FOR INSERT
  WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can view all partnership requests"
  ON public.partnership_requests
  FOR SELECT
  USING (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can update partnership requests"
  ON public.partnership_requests
  FOR UPDATE
  USING (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can delete partnership requests"
  ON public.partnership_requests
  FOR DELETE
  USING (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_partnership_requests_updated_at ON public.partnership_requests;
CREATE TRIGGER update_partnership_requests_updated_at
  BEFORE UPDATE ON public.partnership_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_partnership_requests_status ON public.partnership_requests(status);
CREATE INDEX IF NOT EXISTS idx_partnership_requests_created_at ON public.partnership_requests(created_at DESC);

COMMENT ON TABLE public.partnership_requests IS 'Referral program partnership requests';
COMMENT ON COLUMN public.partnership_requests.friend_telegram IS 'Friend telegram contact for referral';
COMMENT ON COLUMN public.partnership_requests.friend_phone IS 'Friend phone contact for referral';
