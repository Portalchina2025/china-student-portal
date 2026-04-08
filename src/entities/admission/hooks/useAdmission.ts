import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useToast } from '@shared/hooks/use-toast';
import { getErrorMessage } from '@shared/lib/error';
import { notifyResponsibleAdmin } from '@shared/lib/studentActivityNotification';
import { useAuth } from '@entities/session';

import {
  deleteHomeworkFile,
  fetchHomeworkTimeline,
  fetchLessonSubmissions,
  fetchLessonWithDetails,
  fetchModulesWithLessons,
  fetchStudentProgress,
  fetchStudentSubmissions,
  getHomeworkDownloadUrl,
  getMaterialDownloadUrl,
  markLessonCompleted,
  uploadHomeworkFile,
  upsertHomeworkSubmission,
} from '../api/admissionApi';
import type {
  AdmissionHomeworkItem,
  AdmissionLesson,
  CourseProgress,
  HomeworkStatus,
  ModuleWithProgress,
  StudentHomeworkSubmission,
} from '../model/types';

// Ключи для кэша запросов
export const ADMISSION_QUERY_KEYS = {
  modules: (studentId?: string) => ['admission', 'modules', studentId] as const,
  lesson: (id: string) => ['admission', 'lesson', id] as const,
  studentProgress: (studentId: string) => ['admission', 'progress', studentId] as const,
  studentSubmissions: (studentId: string) => ['admission', 'submissions', studentId] as const,
  lessonSubmissions: (studentId: string, lessonId: string) =>
    ['admission', 'lesson-submissions', studentId, lessonId] as const,
  homeworkTimeline: (submissionIds: string[]) =>
    ['admission', 'homework-timeline', submissionIds.slice().sort().join(',')] as const,
};

// Хук для получения модулей с уроками (с учетом доступа студента)
export function useModules(studentId?: string) {
  return useQuery({
    queryKey: ADMISSION_QUERY_KEYS.modules(studentId),
    queryFn: () => fetchModulesWithLessons(studentId),
    staleTime: 5 * 60 * 1000, // 5 минут
  });
}

// Хук для получения модулей с прогрессом студента
export function useModulesWithProgress(studentId?: string) {
  const { data: modules, isLoading: modulesLoading, error: modulesError } = useModules(studentId);
  const { data: progress, isLoading: progressLoading } = useQuery({
    queryKey: ADMISSION_QUERY_KEYS.studentProgress(studentId || ''),
    queryFn: () => fetchStudentProgress(studentId!),
    enabled: !!studentId,
  });
  const { data: submissions } = useQuery({
    queryKey: ADMISSION_QUERY_KEYS.studentSubmissions(studentId || ''),
    queryFn: () => fetchStudentSubmissions(studentId!),
    enabled: !!studentId,
    refetchInterval: 60_000,
  });

  const isLessonCompleted = (lesson: AdmissionLesson): boolean => {
    const manuallyCompleted = progress?.some(
      (p) => p.lesson_id === lesson.id && p.is_completed
    );
    if (manuallyCompleted) return true;

    const hwItems = lesson.homework_items || [];
    if (hwItems.length === 0) return false;

    return hwItems.every((item) => {
      const sub = submissions?.find((s) => s.homework_item_id === item.id);
      return sub?.status === 'approved';
    });
  };

  let totalHomeworkItems = 0;
  let approvedHomeworkItems = 0;

  const modulesWithProgress: ModuleWithProgress[] = (modules || []).map((module) => {
    const lessons = module.lessons || [];
    const completedLessons = lessons.filter(isLessonCompleted).length;

    lessons.forEach((lesson: AdmissionLesson) => {
      const hwItems = lesson.homework_items || [];
      totalHomeworkItems += hwItems.length;
      hwItems.forEach((item) => {
        const sub = submissions?.find((s) => s.homework_item_id === item.id);
        if (sub?.status === 'approved') approvedHomeworkItems++;
      });
    });

    return {
      ...module,
      totalLessons: lessons.length,
      completedLessons,
    };
  });

  const totalLessons = modulesWithProgress.reduce((sum, m) => sum + m.totalLessons, 0);
  const completedLessons = modulesWithProgress.reduce((sum, m) => sum + m.completedLessons, 0);

  const courseProgress: CourseProgress = {
    totalLessons,
    completedLessons,
    totalHomeworkItems,
    approvedHomeworkItems,
    progressPercent: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
  };

  return {
    modules: modulesWithProgress,
    courseProgress,
    isLoading: modulesLoading || progressLoading,
    error: modulesError,
    submissions,
    progress,
  };
}

// Хук для получения деталей урока
export function useLesson(lessonId: string | null) {
  return useQuery({
    queryKey: ADMISSION_QUERY_KEYS.lesson(lessonId || ''),
    queryFn: () => fetchLessonWithDetails(lessonId!),
    enabled: !!lessonId,
    staleTime: 5 * 60 * 1000,
  });
}

// Хук для получения сабмитов ДЗ урока
export function useLessonSubmissions(studentId: string | undefined, homeworkItems: AdmissionHomeworkItem[]) {
  const homeworkItemIds = homeworkItems.map((item) => item.id);

  return useQuery({
    queryKey: ADMISSION_QUERY_KEYS.lessonSubmissions(studentId || '', homeworkItemIds.join(',')),
    queryFn: () => fetchLessonSubmissions(studentId!, homeworkItemIds),
    enabled: !!studentId && homeworkItemIds.length > 0,
    refetchInterval: 60_000,
  });
}

export function useHomeworkTimeline(submissionIds: string[]) {
  return useQuery({
    queryKey: ADMISSION_QUERY_KEYS.homeworkTimeline(submissionIds),
    queryFn: () => fetchHomeworkTimeline(submissionIds),
    enabled: submissionIds.length > 0,
    staleTime: 30 * 1000,
  });
}

// Хук для загрузки файла ДЗ
export function useUploadHomework() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      homeworkItemId,
      file,
      studentId,
    }: {
      homeworkItemId: string;
      file: File;
      studentId?: string;
    }) => {
      const effectiveStudentId = studentId || user?.id;
      if (!effectiveStudentId) throw new Error('Пользователь не авторизован');

      // Загружаем файл в storage
      const { bucket, key } = await uploadHomeworkFile(effectiveStudentId, homeworkItemId, file);

      // Создаем/обновляем запись о сабмите
      const submission = await upsertHomeworkSubmission(effectiveStudentId, homeworkItemId, {
        status: 'pending_review' as HomeworkStatus,
        file_name: file.name,
        s3_bucket: bucket,
        s3_key: key,
        file_size: file.size,
        mime_type: file.type,
        admin_comment: null,
        submitted_at: new Date().toISOString(),
        reviewed_at: null,
        reviewed_by: null,
      });

      return submission;
    },
    onSuccess: (_, variables) => {
      const effectiveStudentId = variables.studentId || user?.id;
      if (effectiveStudentId) {
        queryClient.invalidateQueries({
          queryKey: ['admission', 'submissions', effectiveStudentId]
        });
        queryClient.invalidateQueries({
          queryKey: ['admission', 'lesson-submissions']
        });
        queryClient.invalidateQueries({
          queryKey: ['admission', 'homework-timeline']
        });
      }
      toast({
        title: 'Успешно',
        description: 'Файл загружен и отправлен на проверку',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка загрузки',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Хук для удаления файла ДЗ
export function useDeleteHomework() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      submission,
      studentId,
    }: {
      submission: StudentHomeworkSubmission;
      studentId?: string;
    }) => {
      const effectiveStudentId = studentId || user?.id;
      if (!effectiveStudentId) throw new Error('Пользователь не авторизован');

      // Удаляем файл из storage если есть
      if (submission.s3_bucket && submission.s3_key) {
        await deleteHomeworkFile(submission.s3_bucket, submission.s3_key);
      }

      // Обновляем запись - сбрасываем статус
      await upsertHomeworkSubmission(effectiveStudentId, submission.homework_item_id, {
        status: 'not_uploaded' as HomeworkStatus,
        file_name: null,
        s3_bucket: null,
        s3_key: null,
        file_size: null,
        mime_type: null,
        admin_comment: null,
        submitted_at: null,
        reviewed_at: null,
        reviewed_by: null,
      });
    },
    onSuccess: (_, variables) => {
      const effectiveStudentId = variables.studentId || user?.id;
      if (effectiveStudentId) {
        queryClient.invalidateQueries({
          queryKey: ['admission', 'submissions', effectiveStudentId]
        });
        queryClient.invalidateQueries({
          queryKey: ['admission', 'lesson-submissions']
        });
        queryClient.invalidateQueries({
          queryKey: ['admission', 'homework-timeline']
        });
      }
      toast({
        title: 'Успешно',
        description: 'Файл удален',
      });
    },
    onError: (error) => {
      toast({
        title: 'Ошибка удаления',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    },
  });
}

// Хук для скачивания материала
export function useDownloadMaterial() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ bucket, key }: { bucket: string; key: string }) => {
      const url = await getMaterialDownloadUrl(bucket, key);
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

// Хук для скачивания файла ДЗ
export function useDownloadHomework() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ bucket, key }: { bucket: string; key: string }) => {
      const url = await getHomeworkDownloadUrl(bucket, key);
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

// Хук для отметки урока завершенным
export function useMarkLessonCompleted() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ lessonId, studentId }: { lessonId: string; studentId?: string }) => {
      const effectiveStudentId = studentId || user?.id;
      if (!effectiveStudentId) throw new Error('Пользователь не авторизован');

      return markLessonCompleted(effectiveStudentId, lessonId);
    },
    onSuccess: (_, variables) => {
      const effectiveStudentId = variables.studentId || user?.id;
      if (effectiveStudentId) {
        queryClient.invalidateQueries({
          queryKey: ADMISSION_QUERY_KEYS.studentProgress(effectiveStudentId)
        });
        if (!variables.studentId) {
          notifyResponsibleAdmin(
            effectiveStudentId,
            'Урок пройден',
            `Студент завершил урок в разделе «Поступление»`,
            'student_activity'
          );
        }
      }
      toast({
        title: 'Успешно',
        description: 'Урок отмечен как пройденный',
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

// Вычисление общего статуса ДЗ для урока
export function getLessonHomeworkStatus(
  homeworkItems: AdmissionHomeworkItem[],
  submissions: StudentHomeworkSubmission[]
): HomeworkStatus {
  if (homeworkItems.length === 0) return 'approved';

  const itemStatuses = homeworkItems.map((item) => {
    const submission = submissions.find((s) => s.homework_item_id === item.id);
    return submission?.status || 'not_uploaded';
  });

  // Если хотя бы один на доработке - урок на доработке
  if (itemStatuses.includes('needs_revision')) return 'needs_revision';

  // Если хотя бы один на проверке - урок на проверке
  if (itemStatuses.includes('pending_review')) return 'pending_review';

  // Если все утверждены - урок утвержден
  if (itemStatuses.every((s) => s === 'approved')) return 'approved';

  // Иначе не загружено
  return 'not_uploaded';
}
