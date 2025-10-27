-- Admin student activity table to track admin interactions with students

CREATE TABLE IF NOT EXISTS public.admin_student_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity_type VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.admin_student_activity ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$ BEGIN
  CREATE POLICY "Admins can view their own activity"
  ON public.admin_student_activity
  FOR SELECT
  USING (
    admin_id = (select auth.uid()) AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can insert their own activity"
  ON public.admin_student_activity
  FOR INSERT
  WITH CHECK (
    admin_id = (select auth.uid()) AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can delete their own activity"
  ON public.admin_student_activity
  FOR DELETE
  USING (
    admin_id = (select auth.uid()) AND public.is_admin((select auth.uid()))
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_admin_student_activity_admin_created ON public.admin_student_activity(admin_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_student_activity_student ON public.admin_student_activity(student_id);
CREATE INDEX IF NOT EXISTS idx_admin_student_activity_type ON public.admin_student_activity(activity_type);

-- Function to update or insert activity (upsert-like behavior)
CREATE OR REPLACE FUNCTION public.record_admin_student_activity(
  p_admin_id UUID,
  p_student_id UUID,
  p_activity_type VARCHAR
)
RETURNS VOID AS $$
BEGIN
  -- Delete old activity of the same type for this admin-student pair
  DELETE FROM public.admin_student_activity
  WHERE admin_id = p_admin_id
    AND student_id = p_student_id
    AND activity_type = p_activity_type;

  -- Insert new activity record
  INSERT INTO public.admin_student_activity (admin_id, student_id, activity_type)
  VALUES (p_admin_id, p_student_id, p_activity_type);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

COMMENT ON TABLE public.admin_student_activity IS 'Tracks admin interactions with students for recent activity tracking';
COMMENT ON COLUMN public.admin_student_activity.activity_type IS 'Type of activity: view, create, edit';
COMMENT ON FUNCTION public.record_admin_student_activity IS 'Records admin activity with a student, replacing old activity of same type';
