import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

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
    name: string;
  };
}

export function useApplications() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setApplications([]);
      setLoading(false);
      return;
    }

    const fetchApplications = async () => {
      const { data, error } = await supabase
        .from('applications')
        .select(`
          *,
          university:universities(name)
        `)
        .eq('student_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching applications:', error);
      } else {
        setApplications(data || []);
      }
      setLoading(false);
    };

    fetchApplications();
  }, [user]);

  return { applications, loading };
}
