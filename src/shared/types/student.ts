/**
 * Student profile type for display purposes
 */
export interface StudentProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  middle_name?: string | null;
  email: string | null;
  phone?: string | null;
  role?: string;
}

/**
 * Format student full name from profile data
 */
export function formatFullName(student: StudentProfile | null | undefined): string {
  if (!student) return 'Не указано';
  const parts = [student.last_name, student.first_name, student.middle_name].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : 'Не указано';
}

