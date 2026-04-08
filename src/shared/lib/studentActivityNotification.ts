import { supabase } from '@shared/api/supabase/client';

/**
 * Sends a notification to the responsible admin about a student action.
 * Falls back to all admins if no responsible admin is assigned.
 */
export async function notifyResponsibleAdmin(
  studentId: string,
  title: string,
  message: string,
  notificationType: 'student_activity' | 'homework_upload' | 'document_upload' = 'student_activity'
): Promise<void> {
  try {
    const { data: student } = await supabase
      .from('profiles')
      .select('responsible_admin_id')
      .eq('id', studentId)
      .single();

    if (student?.responsible_admin_id) {
      await supabase.from('notifications').insert({
        user_id: student.responsible_admin_id,
        type: notificationType,
        title,
        message,
      });
    } else {
      const { data: admins } = await supabase
        .from('profiles')
        .select('id')
        .eq('role', 'admin');

      if (admins) {
        await supabase.from('notifications').insert(
          admins.map((admin) => ({
            user_id: admin.id,
            type: notificationType,
            title,
            message,
          }))
        );
      }
    }
  } catch (error) {
    console.error('Error sending student activity notification:', error);
  }
}
