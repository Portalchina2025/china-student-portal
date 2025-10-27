-- Currency exchange information table

CREATE TABLE IF NOT EXISTS public.currency_exchange_info (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guide_s3_key TEXT,
  guide_s3_bucket TEXT,
  telegram_contact TEXT,
  file_category_id UUID REFERENCES public.file_categories(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.currency_exchange_info ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$ BEGIN
  CREATE POLICY "Everyone can view currency info"
  ON public.currency_exchange_info
  FOR SELECT
  USING (true);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can manage currency info"
  ON public.currency_exchange_info
  FOR ALL
  USING (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_currency_exchange_info_updated_at ON public.currency_exchange_info;
CREATE TRIGGER update_currency_exchange_info_updated_at
  BEFORE UPDATE ON public.currency_exchange_info
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_currency_exchange_info_file_category_id ON public.currency_exchange_info(file_category_id);
