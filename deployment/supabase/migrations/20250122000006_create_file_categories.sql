-- Create file_categories table
CREATE TABLE file_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  value text NOT NULL UNIQUE,
  label text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add trigger for updated_at
CREATE TRIGGER update_file_categories_updated_at
  BEFORE UPDATE ON file_categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert default categories
INSERT INTO file_categories (value, label, display_order) VALUES
  ('guides', 'Руководства', 1),
  ('forms', 'Бланки и формы', 2),
  ('presentations', 'Презентации', 3),
  ('videos', 'Видеоматериалы', 4),
  ('other', 'Прочее', 5);

-- Enable RLS
ALTER TABLE file_categories ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Everyone can view categories"
  ON file_categories FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage categories"
  ON file_categories FOR ALL
  USING (is_admin(auth.uid()));

COMMENT ON TABLE file_categories IS 'Categories for useful files';
COMMENT ON COLUMN file_categories.value IS 'Unique category identifier (e.g., guides, forms)';
COMMENT ON COLUMN file_categories.label IS 'Display name in Russian';
COMMENT ON COLUMN file_categories.display_order IS 'Order for displaying in UI';
