-- Admin activity log table for comprehensive audit trail

CREATE TABLE IF NOT EXISTS public.admin_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action_type VARCHAR(50) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id UUID,
  entity_name TEXT,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.admin_activity_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$ BEGIN
  CREATE POLICY "Admins can view all activity logs"
  ON public.admin_activity_log
  FOR SELECT
  USING (public.is_admin((select auth.uid())));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can insert their own activity"
  ON public.admin_activity_log
  FOR INSERT
  WITH CHECK (
    admin_id = (select auth.uid()) AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_admin_activity_log_admin_created ON public.admin_activity_log(admin_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_activity_log_created ON public.admin_activity_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_activity_log_entity ON public.admin_activity_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_admin_activity_log_action ON public.admin_activity_log(action_type);

-- Function to log admin activity
CREATE OR REPLACE FUNCTION public.log_admin_activity(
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
  INSERT INTO public.admin_activity_log (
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- View for activity log with admin names
CREATE OR REPLACE VIEW public.admin_activity_log_with_names AS
SELECT
  aal.*,
  p.first_name as admin_first_name,
  p.last_name as admin_last_name,
  p.email as admin_email
FROM public.admin_activity_log aal
LEFT JOIN public.profiles p ON aal.admin_id = p.id
ORDER BY aal.created_at DESC;

COMMENT ON TABLE public.admin_activity_log IS 'Comprehensive audit log of all admin actions in the system';
COMMENT ON COLUMN public.admin_activity_log.action_type IS 'Type of action: create, edit, delete, upload, download, view';
COMMENT ON COLUMN public.admin_activity_log.entity_type IS 'Type of entity: student, application, university, admin, file';
COMMENT ON COLUMN public.admin_activity_log.entity_id IS 'ID of the entity (can be null for some actions)';
COMMENT ON COLUMN public.admin_activity_log.entity_name IS 'Human-readable name (student name, file name, etc.)';
COMMENT ON COLUMN public.admin_activity_log.details IS 'Additional details about the action in JSON format';
COMMENT ON FUNCTION public.log_admin_activity IS 'Logs admin activity with optional details';
COMMENT ON VIEW public.admin_activity_log_with_names IS 'Activity log joined with admin profile information for display';
