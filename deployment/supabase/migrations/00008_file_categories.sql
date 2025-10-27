-- File categories for useful files

CREATE TABLE IF NOT EXISTS public.file_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  value TEXT NOT NULL,
  label TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.file_categories ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$ BEGIN
  CREATE POLICY "Everyone can view categories"
  ON public.file_categories
  FOR SELECT
  USING (true);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can manage categories"
  ON public.file_categories
  FOR ALL
  USING (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_file_categories_updated_at ON public.file_categories;
CREATE TRIGGER update_file_categories_updated_at
  BEFORE UPDATE ON public.file_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default categories (only if table is empty)
INSERT INTO public.file_categories (value, label, display_order)
SELECT 'guides', 'Руководства', 1
WHERE NOT EXISTS (SELECT 1 FROM public.file_categories WHERE value = 'guides');

INSERT INTO public.file_categories (value, label, display_order)
SELECT 'forms', 'Бланки и формы', 2
WHERE NOT EXISTS (SELECT 1 FROM public.file_categories WHERE value = 'forms');

INSERT INTO public.file_categories (value, label, display_order)
SELECT 'presentations', 'Презентации', 3
WHERE NOT EXISTS (SELECT 1 FROM public.file_categories WHERE value = 'presentations');

INSERT INTO public.file_categories (value, label, display_order)
SELECT 'videos', 'Видеоматериалы', 4
WHERE NOT EXISTS (SELECT 1 FROM public.file_categories WHERE value = 'videos');

INSERT INTO public.file_categories (value, label, display_order)
SELECT 'other', 'Прочее', 5
WHERE NOT EXISTS (SELECT 1 FROM public.file_categories WHERE value = 'other');

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_file_categories_value ON public.file_categories(value);
CREATE INDEX IF NOT EXISTS idx_file_categories_display_order ON public.file_categories(display_order);

COMMENT ON TABLE public.file_categories IS 'Categories for useful files';
COMMENT ON COLUMN public.file_categories.value IS 'Unique category identifier (e.g., guides, forms)';
COMMENT ON COLUMN public.file_categories.label IS 'Display name in Russian';
COMMENT ON COLUMN public.file_categories.display_order IS 'Order for displaying in UI';
