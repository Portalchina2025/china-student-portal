import { supabase } from "@/integrations/supabase/client";

type ActivityType = 'view' | 'create' | 'edit';

/**
 * Records admin activity with a student
 * @param studentId - The student's ID
 * @param activityType - Type of activity: 'view', 'create', or 'edit'
 */
export async function recordAdminStudentActivity(
  studentId: string,
  activityType: ActivityType
): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Check if user is admin
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') return;

    // Call the database function to record activity
    const { error } = await supabase.rpc('record_admin_student_activity', {
      p_admin_id: user.id,
      p_student_id: studentId,
      p_activity_type: activityType
    });

    if (error) {
      console.error('Error recording admin activity:', error);
    }
  } catch (error) {
    console.error('Error in recordAdminStudentActivity:', error);
  }
}
