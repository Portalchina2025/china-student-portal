import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@shared/api/supabase/client";
import { useAuth } from "@entities/session/model/useAuth";
import { recordAdminStudentActivity } from "@shared/lib/adminActivity";
import { useEffect } from "react";

type StudentProfile = {
  first_name: string;
  last_name: string;
  middle_name?: string;
} | null;

/**
 * Хук для определения режима просмотра админом и загрузки имени студента
 * Используется на всех страницах студенческого портала, которые админ может просматривать
 */
export function useAdminViewMode() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();

  // Определяем, находимся ли мы в режиме просмотра админом
  const isAdminView = !!studentId && isAdmin;

  // Пытаемся получить данные из кэша синхронно
  const cachedData = queryClient.getQueryData<StudentProfile>(['student-profile-admin-view', studentId]);

  // Загружаем имя студента, если в режиме админа
  const { data: studentProfile, isLoading } = useQuery<StudentProfile>({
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
    initialData: cachedData, // Используем кэшированные данные как начальные
    staleTime: Infinity, // Данные никогда не устаревают
    gcTime: 1000 * 60 * 60, // Хранить в кеше 1 час
    refetchOnMount: false, // Не перезагружать при монтировании
    refetchOnWindowFocus: false, // Не перезагружать при фокусе окна
    refetchOnReconnect: false, // Не перезагружать при переподключении
  });

  // Формируем имя студента (Имя Фамилия - как видит сам студент)
  // Показываем кэшированные данные сразу, или placeholder во время первой загрузки
  const studentName = studentProfile
    ? [studentProfile.first_name, studentProfile.last_name]
        .filter(Boolean)
        .join(' ') || 'Студент'
    : (cachedData
        ? [cachedData.first_name, cachedData.last_name].filter(Boolean).join(' ') || 'Студент'
        : 'Загрузка...');

  // Record admin activity when viewing student page
  useEffect(() => {
    if (isAdminView && studentId) {
      recordAdminStudentActivity(studentId, 'view');
    }
  }, [isAdminView, studentId]);

  // Функция для возврата в админку
  const onBackToAdmin = () => {
    navigate('/admin/students');
  };

  // Возвращаем null если не в режиме админа, иначе объект adminViewMode
  // ВАЖНО: возвращаем объект сразу, даже если данные еще загружаются
  return isAdminView
    ? {
        studentName,
        onBackToAdmin,
        studentId,
        isLoading,
      }
    : null;
}
