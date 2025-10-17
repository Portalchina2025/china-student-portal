import { useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    let loadingTimeout: NodeJS.Timeout;

    const fetchRole = async (userId: string) => {
      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', userId)
          .maybeSingle();
        if (mounted) {
          setIsAdmin(!error && profile?.role === 'admin');
          setLoading(false);
        }
      } catch (e) {
        console.error('Error fetching profile:', e);
        if (mounted) {
          setIsAdmin(false);
          setLoading(false);
        }
      }
    };

    // 1) Subscribe FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchRole(session.user.id);
      } else {
        setIsAdmin(false);
        setLoading(false);
      }
    });

    // 2) Then initialize current session
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        if (!mounted) return;
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          fetchRole(session.user.id);
        } else {
          setIsAdmin(false);
          setLoading(false);
        }
      })
      .catch((error) => {
        console.error('Error getting session:', error);
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      clearTimeout(loadingTimeout);
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  return { user, session, loading, isAdmin, signOut };
}
