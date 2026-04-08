import { supabase } from '@shared/api/supabase/client';

import type {
  AdmissionHomeworkItem,
  AdmissionLesson,
  AdmissionMaterial,
  AdmissionModule,
  HomeworkTimelineEvent,
  StudentHomeworkSubmission,
  StudentLessonProgress,
} from '../model/types';

// Получение всех модулей с уроками (для админа - все, для студента - с учетом доступа)
export const fetchModulesWithLessons = async (studentId?: string): Promise<AdmissionModule[]> => {
  // Получаем все модули
  const { data: modulesData, error: modulesError } = await supabase
    .from('admission_modules')
    .select(`
      *,
      lessons:admission_lessons(
        *,
        homework_items:admission_homework_items(id, lesson_id, order_num)
      )
    `)
    .order('order_num', { ascending: true });

  if (modulesError) throw modulesError;

  // Если передан studentId, фильтруем модули по доступу студента
  if (studentId) {
    // Получаем персональные настройки доступа студента
    const { data: accessData, error: accessError } = await supabase
      .from('student_module_access')
      .select('module_id, is_enabled')
      .eq('student_id', studentId);

    if (accessError) throw accessError;

    const accessMap = new Map(
      (accessData || []).map((a) => [a.module_id, a.is_enabled])
    );

    const filteredModules = (modulesData || []).filter((module) => {
      const personalAccess = accessMap.get(module.id);
      return personalAccess !== undefined ? personalAccess : module.is_visible;
    });

    // Сортируем уроки внутри каждого модуля и фильтруем по видимости
    return filteredModules.map((module) => ({
      ...module,
      lessons: (module.lessons || [])
        .filter((lesson: AdmissionLesson) => lesson.is_visible)
        .sort((a: AdmissionLesson, b: AdmissionLesson) => a.order_num - b.order_num),
    }));
  }

  // Для админа - показываем все модули (включая скрытые)
  const modules = (modulesData || []).map((module) => ({
    ...module,
    lessons: (module.lessons || []).sort((a: AdmissionLesson, b: AdmissionLesson) => a.order_num - b.order_num),
  }));

  return modules;
};

// Получение урока с деталями
export const fetchLessonWithDetails = async (lessonId: string): Promise<AdmissionLesson | null> => {
  const { data, error } = await supabase
    .from('admission_lessons')
    .select(`
      *,
      module:admission_modules(*),
      materials:admission_materials(*),
      homework_items:admission_homework_items(*)
    `)
    .eq('id', lessonId)
    .single();

  if (error) throw error;

  if (data) {
    // Сортируем материалы и пункты ДЗ
    data.materials = (data.materials || []).sort((a: AdmissionMaterial, b: AdmissionMaterial) => a.order_num - b.order_num);
    data.homework_items = (data.homework_items || []).sort((a: AdmissionHomeworkItem, b: AdmissionHomeworkItem) => a.order_num - b.order_num);
  }

  return data;
};

// Получение прогресса студента по всем урокам
export const fetchStudentProgress = async (studentId: string): Promise<StudentLessonProgress[]> => {
  const { data, error } = await supabase
    .from('student_lesson_progress')
    .select('*')
    .eq('student_id', studentId);

  if (error) throw error;
  return data || [];
};

// Получение всех сабмитов ДЗ студента
export const fetchStudentSubmissions = async (studentId: string): Promise<StudentHomeworkSubmission[]> => {
  const { data, error } = await supabase
    .from('student_homework_submissions')
    .select('*')
    .eq('student_id', studentId);

  if (error) throw error;
  return data || [];
};

export const fetchStudentHomeworkSubmission = async (
  studentId: string,
  homeworkItemId: string
): Promise<StudentHomeworkSubmission | null> => {
  const { data, error } = await supabase
    .from('student_homework_submissions')
    .select('*')
    .eq('student_id', studentId)
    .eq('homework_item_id', homeworkItemId)
    .maybeSingle();

  if (error) throw error;
  return data;
};

// Получение сабмитов ДЗ для конкретного урока
export const fetchLessonSubmissions = async (
  studentId: string,
  homeworkItemIds: string[]
): Promise<StudentHomeworkSubmission[]> => {
  if (homeworkItemIds.length === 0) return [];

  const { data, error } = await supabase
    .from('student_homework_submissions')
    .select('*')
    .eq('student_id', studentId)
    .in('homework_item_id', homeworkItemIds);

  if (error) throw error;
  return data || [];
};

// Создание или обновление сабмита ДЗ
export const upsertHomeworkSubmission = async (
  studentId: string,
  homeworkItemId: string,
  data: Partial<StudentHomeworkSubmission>
): Promise<StudentHomeworkSubmission> => {
  // Сначала проверяем, есть ли уже запись
  const { data: existing } = await supabase
    .from('student_homework_submissions')
    .select('id')
    .eq('student_id', studentId)
    .eq('homework_item_id', homeworkItemId)
    .single();

  if (existing) {
    // Обновляем существующую запись
    const { data: updated, error } = await supabase
      .from('student_homework_submissions')
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (error) throw error;
    return updated;
  } else {
    // Создаем новую запись
    const { data: created, error } = await supabase
      .from('student_homework_submissions')
      .insert({
        student_id: studentId,
        homework_item_id: homeworkItemId,
        ...data,
      })
      .select()
      .single();

    if (error) throw error;
    return created;
  }
};

export const createHomeworkTimelineEvent = async (
  event: Omit<HomeworkTimelineEvent, 'id' | 'actor'>
): Promise<HomeworkTimelineEvent> => {
  const { data, error } = await supabase
    .from('homework_submission_timeline')
    .insert({
      submission_id: event.submission_id,
      actor_id: event.actor_id,
      actor_role: event.actor_role,
      event_type: event.event_type,
      from_status: event.from_status,
      to_status: event.to_status,
      admin_comment: event.admin_comment,
      file_name: event.file_name,
      created_at: event.created_at,
    })
    .select(`
      *,
      actor:profiles!homework_submission_timeline_actor_id_fkey(first_name, last_name)
    `)
    .single();

  if (error) throw error;
  return data;
};

export const fetchHomeworkTimeline = async (
  submissionIds: string[]
): Promise<HomeworkTimelineEvent[]> => {
  if (submissionIds.length === 0) return [];

  const { data, error } = await supabase
    .from('homework_submission_timeline')
    .select(`
      *,
      actor:profiles!homework_submission_timeline_actor_id_fkey(first_name, last_name)
    `)
    .in('submission_id', submissionIds)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
};

// Загрузка файла ДЗ в storage
export const uploadHomeworkFile = async (
  studentId: string,
  homeworkItemId: string,
  file: File
): Promise<{ bucket: string; key: string }> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${studentId}/${homeworkItemId}-${Date.now()}.${fileExt}`;
  const bucket = 'homework';

  const { error } = await supabase.storage
    .from(bucket)
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) throw error;

  return { bucket, key: fileName };
};

// Удаление файла ДЗ из storage
export const deleteHomeworkFile = async (bucket: string, key: string): Promise<void> => {
  const { error } = await supabase.storage.from(bucket).remove([key]);
  if (error) throw error;
};

// Получение подписанной ссылки на файл материала
export const getMaterialDownloadUrl = async (
  bucket: string,
  key: string
): Promise<string> => {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(key, 300); // 5 минут

  if (error) throw error;
  if (!data?.signedUrl) throw new Error('Не удалось получить ссылку на файл');

  return data.signedUrl;
};

// Получение подписанной ссылки на файл ДЗ
export const getHomeworkDownloadUrl = async (
  bucket: string,
  key: string
): Promise<string> => {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(key, 300);

  if (error) throw error;
  if (!data?.signedUrl) throw new Error('Не удалось получить ссылку на файл');

  return data.signedUrl;
};

// Отметить урок как завершенный
export const markLessonCompleted = async (
  studentId: string,
  lessonId: string
): Promise<StudentLessonProgress> => {
  const { data: existing } = await supabase
    .from('student_lesson_progress')
    .select('id')
    .eq('student_id', studentId)
    .eq('lesson_id', lessonId)
    .single();

  if (existing) {
    const { data, error } = await supabase
      .from('student_lesson_progress')
      .update({
        is_completed: true,
        completed_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase
      .from('student_lesson_progress')
      .insert({
        student_id: studentId,
        lesson_id: lessonId,
        is_completed: true,
        completed_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};
