-- Update currency_exchange_info table
-- Remove content field and add file_category_id reference

ALTER TABLE public.currency_exchange_info
  DROP COLUMN IF EXISTS content,
  ADD COLUMN IF NOT EXISTS file_category_id UUID REFERENCES file_categories(id) ON DELETE SET NULL;

-- Update existing record to use "Обмен валют" category if it exists
UPDATE public.currency_exchange_info
SET file_category_id = (
  SELECT id FROM file_categories WHERE label = 'Обмен валют' LIMIT 1
)
WHERE file_category_id IS NULL;
