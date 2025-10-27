-- Visa information table for storing visa guide content

CREATE TABLE IF NOT EXISTS public.visa_info (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  checklist_s3_key TEXT,
  checklist_s3_bucket TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.visa_info ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$ BEGIN
  CREATE POLICY "Everyone can view visa info"
  ON public.visa_info
  FOR SELECT
  USING (true);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can manage visa info"
  ON public.visa_info
  FOR ALL
  USING (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_visa_info_updated_at ON public.visa_info;
CREATE TRIGGER update_visa_info_updated_at
  BEFORE UPDATE ON public.visa_info
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
