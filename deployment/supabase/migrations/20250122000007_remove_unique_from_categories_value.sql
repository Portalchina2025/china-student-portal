-- Remove UNIQUE constraint from file_categories.value
-- to allow multiple categories with same label
ALTER TABLE file_categories DROP CONSTRAINT file_categories_value_key;

COMMENT ON COLUMN file_categories.value IS 'Category identifier (e.g., guides, forms) - generated from label';
