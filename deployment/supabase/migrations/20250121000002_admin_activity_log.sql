-- Create admin_activity_log table for comprehensive audit trail
CREATE TABLE IF NOT EXISTS admin_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  action_type VARCHAR(50) NOT NULL, -- 'create', 'edit', 'delete', 'upload', 'download', 'view'
  entity_type VARCHAR(50) NOT NULL, -- 'student', 'application', 'university', 'admin', 'file'
  entity_id UUID, -- ID of the entity (can be null for some actions)
  entity_name TEXT, -- Human-readable name (student name, file name, etc.)
  details JSONB, -- Additional details about the action
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- Foreign key constraint
  CONSTRAINT admin_activity_log_admin_fkey FOREIGN KEY (admin_id) REFERENCES profiles(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX idx_admin_activity_log_admin_created ON admin_activity_log(admin_id, created_at DESC);
CREATE INDEX idx_admin_activity_log_created ON admin_activity_log(created_at DESC);
CREATE INDEX idx_admin_activity_log_entity ON admin_activity_log(entity_type, entity_id);
CREATE INDEX idx_admin_activity_log_action ON admin_activity_log(action_type);

-- Enable RLS
ALTER TABLE admin_activity_log ENABLE ROW LEVEL SECURITY;

-- Policy: Admins can view all activity logs
CREATE POLICY "Admins can view all activity logs"
  ON admin_activity_log
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Admins can insert their own activity
CREATE POLICY "Admins can insert their own activity"
  ON admin_activity_log
  FOR INSERT
  WITH CHECK (
    admin_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Function to log admin activity
CREATE OR REPLACE FUNCTION log_admin_activity(
  p_admin_id UUID,
  p_action_type VARCHAR,
  p_entity_type VARCHAR,
  p_entity_id UUID DEFAULT NULL,
  p_entity_name TEXT DEFAULT NULL,
  p_details JSONB DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_log_id UUID;
BEGIN
  INSERT INTO admin_activity_log (
    admin_id,
    action_type,
    entity_type,
    entity_id,
    entity_name,
    details
  )
  VALUES (
    p_admin_id,
    p_action_type,
    p_entity_type,
    p_entity_id,
    p_entity_name,
    p_details
  )
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- View for activity log with admin names
CREATE OR REPLACE VIEW admin_activity_log_with_names AS
SELECT
  aal.*,
  p.first_name as admin_first_name,
  p.last_name as admin_last_name,
  p.email as admin_email
FROM admin_activity_log aal
LEFT JOIN profiles p ON aal.admin_id = p.id
ORDER BY aal.created_at DESC;

COMMENT ON TABLE admin_activity_log IS 'Comprehensive audit log of all admin actions in the system';
COMMENT ON FUNCTION log_admin_activity IS 'Logs admin activity with optional details';
COMMENT ON VIEW admin_activity_log_with_names IS 'Activity log joined with admin profile information for display';
