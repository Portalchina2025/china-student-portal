import { supabase } from "@/integrations/supabase/client";

export type ActionType = 'create' | 'edit' | 'delete' | 'upload' | 'download' | 'view';
export type EntityType = 'student' | 'application' | 'university' | 'admin' | 'file' | 'useful_file';

interface LogActivityParams {
  actionType: ActionType;
  entityType: EntityType;
  entityId?: string;
  entityName?: string;
  details?: Record<string, any>;
}

/**
 * Logs admin activity to the audit trail
 */
export async function logAdminActivity({
  actionType,
  entityType,
  entityId,
  entityName,
  details,
}: LogActivityParams): Promise<void> {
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

    // Call the database function to log activity
    const { error } = await supabase.rpc('log_admin_activity', {
      p_admin_id: user.id,
      p_action_type: actionType,
      p_entity_type: entityType,
      p_entity_id: entityId || null,
      p_entity_name: entityName || null,
      p_details: details || null,
    });

    if (error) {
      console.error('Error logging admin activity:', error);
    }
  } catch (error) {
    console.error('Error in logAdminActivity:', error);
  }
}
