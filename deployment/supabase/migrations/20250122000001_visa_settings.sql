-- Create visa_settings table for storing visa application settings
CREATE TABLE IF NOT EXISTS visa_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cost INTEGER NOT NULL DEFAULT 20000,
  processing_time TEXT NOT NULL DEFAULT '5-7 рабочих дней',
  included_services TEXT NOT NULL DEFAULT 'Включены сборы, подача и получение',
  parent_visa_contact TEXT NOT NULL DEFAULT '@admin',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL
);

-- Insert default settings
INSERT INTO visa_settings (cost, processing_time, included_services, parent_visa_contact)
VALUES (20000, '5-7 рабочих дней', 'Включены сборы, подача и получение', '@admin')
ON CONFLICT DO NOTHING;

-- Enable RLS
ALTER TABLE visa_settings ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can read settings
CREATE POLICY "Anyone can read visa settings"
  ON visa_settings
  FOR SELECT
  USING (true);

-- Policy: Only admins can update settings
CREATE POLICY "Admins can update visa settings"
  ON visa_settings
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Add trigger to update updated_at
CREATE OR REPLACE FUNCTION update_visa_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  NEW.updated_by = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER visa_settings_updated_at
  BEFORE UPDATE ON visa_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_visa_settings_updated_at();

-- Update visa_requests table to remove visa_type field (if needed)
-- We'll keep it simple and just ignore the field on the frontend
