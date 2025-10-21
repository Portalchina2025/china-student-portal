-- Change useful_files.category from text to uuid (foreign key to file_categories.id)

-- 1. Add new column category_id as uuid
ALTER TABLE useful_files ADD COLUMN category_id uuid;

-- 2. Migrate existing data: match old text category value to file_categories.value and get id
UPDATE useful_files
SET category_id = (
  SELECT id
  FROM file_categories
  WHERE file_categories.value = useful_files.category
  LIMIT 1
)
WHERE category IS NOT NULL;

-- 3. Drop old category column
ALTER TABLE useful_files DROP COLUMN category;

-- 4. Rename category_id to category
ALTER TABLE useful_files RENAME COLUMN category_id TO category;

-- 5. Add foreign key constraint
ALTER TABLE useful_files
ADD CONSTRAINT useful_files_category_fkey
FOREIGN KEY (category) REFERENCES file_categories(id) ON DELETE SET NULL;

COMMENT ON COLUMN useful_files.category IS 'Foreign key to file_categories.id';
