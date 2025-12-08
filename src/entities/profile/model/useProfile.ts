import { useEffect, useState } from 'react';
import { supabase } from '@shared/api/supabase/client';
import { useAuth } from "@entities/session/model/useAuth";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  city?: string;
  birth_date?: string;
  comment?: string;
  status: string;
  progress: number;
  role: 'student' | 'admin';
  created_at: string;
  updated_at: string;
}

export function useProfile(userId?: string) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Используем переданный userId или текущего пользователя
  const effectiveUserId = userId || user?.id;

  useEffect(() => {
    if (!effectiveUserId) {
      setProfile(null);
      setLoading(false);
      return;
    }

    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', effectiveUserId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
      } else {
        setProfile(data);
      }
      setLoading(false);
    };

    fetchProfile();
  }, [effectiveUserId]);

  return { profile, loading };
}
