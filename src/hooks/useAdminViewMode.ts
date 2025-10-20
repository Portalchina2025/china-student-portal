import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

/**
 * Хук для определения режима просмотра админом и загрузки имени студента
 * Используется на всех страницах студенческого портала, которые админ может просматривать
 */
export function useAdminViewMode() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  // Определяем, находимся ли мы в режиме просмотра админом
  const isAdminView = !!studentId && isAdmin;

  // Загружаем имя студента, если в режиме админа
  const { data: studentProfile } = useQuery({
    queryKey: ['student-profile-admin-view', studentId],
    queryFn: async () => {
      if (!studentId) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('first_name, last_name, middle_name')
        .eq('id', studentId)
        .single();

      if (error) {
        console.error('Error loading student profile:', error);
        return null;
      }
      return data;
    },
    enabled: isAdminView,
    staleTime: Infinity, // Данные никогда не устаревают
    gcTime: 1000 * 60 * 30, // Хранить в кеше 30 минут
    placeholderData: (previousData) => previousData, // Показывать предыдущие данные при переходах
  });

  // Формируем полное имя студента
  const studentName = studentProfile
    ? [studentProfile.first_name, studentProfile.last_name]
        .filter(Boolean)
        .join(' ') || 'Студент'
    : 'Студент';

  // Функция для возврата в админку
  const onBackToAdmin = () => {
    navigate('/admin/students');
  };

  // Возвращаем null если не в режиме админа, иначе объект adminViewMode
  return isAdminView
    ? {
        studentName,
        onBackToAdmin,
        studentId,
      }
    : null;
}
