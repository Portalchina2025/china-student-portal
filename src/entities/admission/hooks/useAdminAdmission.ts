import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useToast } from '@shared/hooks/use-toast';
import { getErrorMessage } from '@shared/lib/error';
import { useAuth } from '@entities/session';

import {
  createHomeworkItem,
  createLesson,
  createModule,
  deleteHomeworkItem,
  deleteLesson,
  deleteMaterial,
  deleteModule,
  fetchAllModules,
  fetchAllSubmissions,
  fetchHomeworkStats,
  fetchLessonForAdmin,
  getMaterialFileUrl,
  getSubmissionFileUrl,
  reorderHomeworkItems,
  reorderLessons,
  reorderMaterials,
  reorderModules,
  reviewSubmission,
  updateHomeworkItem,
  updateLesson,
  updateMaterial,
  updateModule,
  uploadMaterial,
} from '../api/adminApi';
import type {
  AdmissionHomeworkItem,
  AdmissionLesson,
  AdmissionMaterial,
  AdmissionModule,
} from '../model/types';

// Ключи для кэша запросов
export const ADMIN_ADMISSION_QUERY_KEYS = {
  modules: ['admin', 'admission', 'modules'] as const,
  lesson: (id: string) => ['admin', 'admission', 'lesson', id] as const,
  submissions: (status?: string) => ['admin', 'admission', 'submissions', status] as const,
  stats: ['admin', 'admission', 'stats'] as const,
};

// ============ МОДУЛИ ============

// Получение всех модулей для админки
export function useAdminModules() {
  return useQuery({
    queryKey: ADMIN_ADMISSION_QUERY_KEYS.modules,
    queryFn: fetchAllModules,
    staleTime: 2 * 60 * 1000, // 2 минуты
  });
}

// Создание модуля
export function useCreateModule() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (data: Pick<AdmissionModule, 'name' | 'description' | 'goal'>) =>
      createModule(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_ADMISSION_QUERY_KEYS.modules });
      toast({
        title: 'Успешно',
        description: 'Модуль создан',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка создания модуля',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Обновление модуля
export function useUpdateModule() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<Pick<AdmissionModule, 'name' | 'description' | 'goal' | 'is_visible' | 'order_num'>>;
    }) => updateModule(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_ADMISSION_QUERY_KEYS.modules });
      toast({
        title: 'Успешно',
        description: 'Модуль обновлен',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка обновления модуля',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Удаление модуля
export function useDeleteModule() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (id: string) => deleteModule(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_ADMISSION_QUERY_KEYS.modules });
      toast({
        title: 'Успешно',
        description: 'Модуль удален',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка удаления модуля',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Изменение порядка модулей
export function useReorderModules() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (modules: Array<{ id: string; order_num: number }>) => reorderModules(modules),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_ADMISSION_QUERY_KEYS.modules });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка изменения порядка',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// ============ УРОКИ ============

// Получение урока для редактирования
export function useAdminLesson(lessonId: string | null) {
  return useQuery({
    queryKey: ADMIN_ADMISSION_QUERY_KEYS.lesson(lessonId || ''),
    queryFn: () => fetchLessonForAdmin(lessonId!),
    enabled: !!lessonId,
    staleTime: 2 * 60 * 1000,
  });
}

// Создание урока
export function useCreateLesson() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (
      data: Pick<
        AdmissionLesson,
        'module_id' | 'name' | 'description' | 'video_url' | 'duration_minutes' | 'homework_duration_minutes'
      >
    ) => createLesson(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_ADMISSION_QUERY_KEYS.modules });
      toast({
        title: 'Успешно',
        description: 'Урок создан',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка создания урока',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Обновление урока
export function useUpdateLesson() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<
        Pick<
          AdmissionLesson,
          'name' | 'description' | 'video_url' | 'duration_minutes' | 'homework_duration_minutes' | 'is_visible' | 'order_num'
        >
      >;
    }) => updateLesson(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ADMIN_ADMISSION_QUERY_KEYS.modules });
      queryClient.invalidateQueries({
        queryKey: ADMIN_ADMISSION_QUERY_KEYS.lesson(variables.id),
      });
      toast({
        title: 'Успешно',
        description: 'Урок обновлен',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка обновления урока',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Удаление урока
export function useDeleteLesson() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (id: string) => deleteLesson(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_ADMISSION_QUERY_KEYS.modules });
      toast({
        title: 'Успешно',
        description: 'Урок удален',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка удаления урока',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Изменение порядка уроков
export function useReorderLessons() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (lessons: Array<{ id: string; order_num: number }>) => reorderLessons(lessons),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_ADMISSION_QUERY_KEYS.modules });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка изменения порядка',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// ============ МАТЕРИАЛЫ ============

// Загрузка материала
export function useUploadMaterial() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({
      lessonId,
      file,
      data,
    }: {
      lessonId: string;
      file: File;
      data: Pick<AdmissionMaterial, 'name' | 'description' | 'material_type'>;
    }) => uploadMaterial(lessonId, file, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ADMIN_ADMISSION_QUERY_KEYS.lesson(variables.lessonId),
      });
      toast({
        title: 'Успешно',
        description: 'Материал загружен',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка загрузки материала',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Обновление материала
export function useUpdateMaterial() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({
      id,
      lessonId,
      data,
    }: {
      id: string;
      lessonId: string;
      data: Partial<Pick<AdmissionMaterial, 'name' | 'description' | 'material_type' | 'order_num'>>;
    }) => updateMaterial(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ADMIN_ADMISSION_QUERY_KEYS.lesson(variables.lessonId),
      });
      toast({
        title: 'Успешно',
        description: 'Материал обновлен',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка обновления материала',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Удаление материала
export function useDeleteMaterial() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ id, lessonId }: { id: string; lessonId: string }) => deleteMaterial(id),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ADMIN_ADMISSION_QUERY_KEYS.lesson(variables.lessonId),
      });
      toast({
        title: 'Успешно',
        description: 'Материал удален',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка удаления материала',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Изменение порядка материалов
export function useReorderMaterials() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      materials,
      lessonId,
    }: {
      materials: Array<{ id: string; order_num: number }>;
      lessonId: string;
    }) => reorderMaterials(materials),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ADMIN_ADMISSION_QUERY_KEYS.lesson(variables.lessonId),
      });
    },
  });
}

// Скачивание материала
export function useDownloadAdminMaterial() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ bucket, key }: { bucket: string; key: string }) => {
      const url = await getMaterialFileUrl(bucket, key);
      window.open(url, '_blank');
    },
    onError: (error) => {
      toast({
        title: 'Ошибка',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// ============ ПУНКТЫ ДЗ ============

// Создание пункта ДЗ
export function useCreateHomeworkItem() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (data: Pick<AdmissionHomeworkItem, 'lesson_id' | 'name' | 'description'>) =>
      createHomeworkItem(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ADMIN_ADMISSION_QUERY_KEYS.lesson(variables.lesson_id),
      });
      toast({
        title: 'Успешно',
        description: 'Пункт ДЗ добавлен',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка добавления пункта ДЗ',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Обновление пункта ДЗ
export function useUpdateHomeworkItem() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({
      id,
      lessonId,
      data,
    }: {
      id: string;
      lessonId: string;
      data: Partial<Pick<AdmissionHomeworkItem, 'name' | 'description' | 'order_num'>>;
    }) => updateHomeworkItem(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ADMIN_ADMISSION_QUERY_KEYS.lesson(variables.lessonId),
      });
      toast({
        title: 'Успешно',
        description: 'Пункт ДЗ обновлен',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка обновления пункта ДЗ',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Удаление пункта ДЗ
export function useDeleteHomeworkItem() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ id, lessonId }: { id: string; lessonId: string }) => deleteHomeworkItem(id),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ADMIN_ADMISSION_QUERY_KEYS.lesson(variables.lessonId),
      });
      toast({
        title: 'Успешно',
        description: 'Пункт ДЗ удален',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка удаления пункта ДЗ',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Изменение порядка пунктов ДЗ
export function useReorderHomeworkItems() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      items,
      lessonId,
    }: {
      items: Array<{ id: string; order_num: number }>;
      lessonId: string;
    }) => reorderHomeworkItems(items),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ADMIN_ADMISSION_QUERY_KEYS.lesson(variables.lessonId),
      });
    },
  });
}

// ============ SUBMISSIONS ============

// Получение всех сабмитов для проверки
export function useAdminSubmissions(status?: string) {
  return useQuery({
    queryKey: ADMIN_ADMISSION_QUERY_KEYS.submissions(status),
    queryFn: () => fetchAllSubmissions(status),
    staleTime: 30 * 1000, // 30 секунд
  });
}

// Проверка ДЗ (изменение статуса)
export function useReviewSubmission() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: ({
      id,
      status,
      admin_comment,
    }: {
      id: string;
      status: 'approved' | 'needs_revision';
      admin_comment?: string;
    }) =>
      reviewSubmission(id, {
        status,
        admin_comment,
        reviewed_by: user?.id || '',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['admin', 'admission', 'submissions'],
      });
      queryClient.invalidateQueries({
        queryKey: ADMIN_ADMISSION_QUERY_KEYS.stats,
      });
      toast({
        title: 'Успешно',
        description: 'Статус ДЗ обновлен',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка проверки ДЗ',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Скачивание файла сабмита
export function useDownloadSubmissionFile() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ bucket, key }: { bucket: string; key: string }) => {
      const url = await getSubmissionFileUrl(bucket, key);
      window.open(url, '_blank');
    },
    onError: (error) => {
      toast({
        title: 'Ошибка',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Статистика по ДЗ
export function useHomeworkStats() {
  return useQuery({
    queryKey: ADMIN_ADMISSION_QUERY_KEYS.stats,
    queryFn: fetchHomeworkStats,
    staleTime: 60 * 1000, // 1 минута
  });
}

// ============ ДОСТУП СТУДЕНТА К МОДУЛЯМ ============

import {
  fetchModulesWithStudentAccess,
  setStudentModuleAccess,
  removeStudentModuleAccess,
} from '../api/adminApi';

// Ключи для кэша
export const STUDENT_ACCESS_QUERY_KEYS = {
  modulesWithAccess: (studentId: string) => ['admin', 'student', studentId, 'moduleAccess'] as const,
};

// Получение модулей с персональными настройками доступа
export function useStudentModulesAccess(studentId?: string) {
  return useQuery({
    queryKey: STUDENT_ACCESS_QUERY_KEYS.modulesWithAccess(studentId || ''),
    queryFn: () => fetchModulesWithStudentAccess(studentId!),
    enabled: !!studentId,
    staleTime: 60 * 1000,
  });
}

// Установка доступа студента к модулю
export function useSetStudentModuleAccess() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: ({
      studentId,
      moduleId,
      isEnabled,
    }: {
      studentId: string;
      moduleId: string;
      isEnabled: boolean;
    }) => setStudentModuleAccess(studentId, moduleId, isEnabled, user?.id || ''),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: STUDENT_ACCESS_QUERY_KEYS.modulesWithAccess(variables.studentId),
      });
      toast({
        title: 'Успешно',
        description: variables.isEnabled ? 'Модуль включен для студента' : 'Модуль отключен для студента',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Сброс персональной настройки (возврат к глобальной)
export function useResetStudentModuleAccess() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({
      studentId,
      moduleId,
    }: {
      studentId: string;
      moduleId: string;
    }) => removeStudentModuleAccess(studentId, moduleId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: STUDENT_ACCESS_QUERY_KEYS.modulesWithAccess(variables.studentId),
      });
      toast({
        title: 'Успешно',
        description: 'Настройка сброшена, используется глобальная видимость',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}
