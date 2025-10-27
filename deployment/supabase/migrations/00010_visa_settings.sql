-- Visa settings table for storing visa application settings

CREATE TABLE IF NOT EXISTS public.visa_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cost INTEGER NOT NULL DEFAULT 20000,
  processing_time TEXT NOT NULL DEFAULT '5-7 рабочих дней',
  included_services TEXT NOT NULL DEFAULT 'Включены сборы, подача и получение',
  parent_visa_contact TEXT NOT NULL DEFAULT '@admin',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- Enable RLS
ALTER TABLE public.visa_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$ BEGIN
  CREATE POLICY "Anyone can read visa settings"
  ON public.visa_settings
  FOR SELECT
  USING (true);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can update visa settings"
  ON public.visa_settings
  FOR UPDATE
  USING (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can insert visa settings"
  ON public.visa_settings
  FOR INSERT
  WITH CHECK (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Function to update visa settings with user tracking
CREATE OR REPLACE FUNCTION public.update_visa_settings_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  NEW.updated_by = (select auth.uid());
  RETURN NEW;
END;
$$;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS visa_settings_updated_at ON public.visa_settings;
CREATE TRIGGER visa_settings_updated_at
  BEFORE UPDATE ON public.visa_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_visa_settings_updated_at();

-- Insert default settings (only if table is empty)
INSERT INTO public.visa_settings (cost, processing_time, included_services, parent_visa_contact)
SELECT 20000, '5-7 рабочих дней', 'Включены сборы, подача и получение', '@admin'
WHERE NOT EXISTS (SELECT 1 FROM public.visa_settings);
