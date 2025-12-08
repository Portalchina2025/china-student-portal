import { useEffect, useState } from 'react';
import { supabase } from '@shared/api/supabase/client';
import { useAuth } from "@entities/session/model/useAuth";

export interface Application {
  id: string;
  student_id: string;
  university_id: string;
  program: string;
  status: string;
  priority: string;
  progress: number;
  deadline?: string;
  submitted_at: string;
  manager_comment?: string;
  university?: {
    name_en: string;
  };
}

export function useApplications(userId?: string) {
  const { user } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  // Используем переданный userId или текущего пользователя
  const effectiveUserId = userId || user?.id;

  useEffect(() => {
    if (!effectiveUserId) {
      setApplications([]);
      setLoading(false);
      return;
    }

    const fetchApplications = async () => {
      const { data, error } = await supabase
        .from('applications')
        .select(`
          *,
          university:universities(name_en)
        `)
        .eq('student_id', effectiveUserId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching applications:', error);
      } else {
        setApplications(data || []);
      }
      setLoading(false);
    };

    fetchApplications();
  }, [effectiveUserId]);

  return { applications, loading };
}
