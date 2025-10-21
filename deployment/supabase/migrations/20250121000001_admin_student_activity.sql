-- Create admin_student_activity table to track admin interactions with students
CREATE TABLE IF NOT EXISTS admin_student_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  activity_type VARCHAR(50) NOT NULL, -- 'view', 'create', 'edit'
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- Indexes for performance
  CONSTRAINT admin_student_activity_admin_fkey FOREIGN KEY (admin_id) REFERENCES profiles(id) ON DELETE CASCADE,
  CONSTRAINT admin_student_activity_student_fkey FOREIGN KEY (student_id) REFERENCES profiles(id) ON DELETE CASCADE
);

-- Index for fast lookups by admin and timestamp
CREATE INDEX idx_admin_student_activity_admin_created ON admin_student_activity(admin_id, created_at DESC);

-- Index for student lookups
CREATE INDEX idx_admin_student_activity_student ON admin_student_activity(student_id);

-- Enable RLS
ALTER TABLE admin_student_activity ENABLE ROW LEVEL SECURITY;

-- Policy: Admins can only see their own activity
CREATE POLICY "Admins can view their own activity"
  ON admin_student_activity
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = admin_student_activity.admin_id
      AND profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Admins can insert their own activity
CREATE POLICY "Admins can insert their own activity"
  ON admin_student_activity
  FOR INSERT
  WITH CHECK (
    admin_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Function to update or insert activity (upsert-like behavior)
-- This will update the timestamp if the same admin views the same student again
CREATE OR REPLACE FUNCTION record_admin_student_activity(
  p_admin_id UUID,
  p_student_id UUID,
  p_activity_type VARCHAR
)
RETURNS VOID AS $$
BEGIN
  -- Delete old activity of the same type for this admin-student pair
  DELETE FROM admin_student_activity
  WHERE admin_id = p_admin_id
    AND student_id = p_student_id
    AND activity_type = p_activity_type;

  -- Insert new activity record
  INSERT INTO admin_student_activity (admin_id, student_id, activity_type)
  VALUES (p_admin_id, p_student_id, p_activity_type);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON TABLE admin_student_activity IS 'Tracks admin interactions with students for recent activity tracking';
COMMENT ON FUNCTION record_admin_student_activity IS 'Records admin activity with a student, replacing old activity of same type';
