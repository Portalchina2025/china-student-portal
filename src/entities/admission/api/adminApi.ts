import { supabase } from '@shared/api/supabase/client';

import type {
  AdmissionHomeworkItem,
  AdmissionLesson,
  AdmissionMaterial,
  AdmissionModule,
  StudentHomeworkSubmission,
} from '../model/types';

// ============ МОДУЛИ ============

// Получение всех модулей (включая скрытые) для админки
export const fetchAllModules = async (): Promise<AdmissionModule[]> => {
  const { data, error } = await supabase
    .from('admission_modules')
    .select(`
      *,
      lessons:admission_lessons(*)
    `)
    .order('order_num', { ascending: true });

  if (error) throw error;

  const modules = (data || []).map((module) => ({
    ...module,
    lessons: (module.lessons || []).sort(
      (a: AdmissionLesson, b: AdmissionLesson) => a.order_num - b.order_num
    ),
  }));

  return modules;
};

// Создание модуля
export const createModule = async (
  data: Pick<AdmissionModule, 'name' | 'description' | 'goal'>
): Promise<AdmissionModule> => {
  // Получаем максимальный order_num
  const { data: modules } = await supabase
    .from('admission_modules')
    .select('order_num')
    .order('order_num', { ascending: false })
    .limit(1);

  const maxOrder = modules?.[0]?.order_num || 0;

  const { data: created, error } = await supabase
    .from('admission_modules')
    .insert({
      name: data.name,
      description: data.description || null,
      goal: data.goal || null,
      order_num: maxOrder + 1,
      is_visible: true,
    })
    .select()
    .single();

  if (error) throw error;
  return created;
};

// Обновление модуля
export const updateModule = async (
  id: string,
  data: Partial<Pick<AdmissionModule, 'name' | 'description' | 'goal' | 'is_visible' | 'order_num'>>
): Promise<AdmissionModule> => {
  const { data: updated, error } = await supabase
    .from('admission_modules')
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return updated;
};

// Удаление модуля
export const deleteModule = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('admission_modules')
    .delete()
    .eq('id', id);

  if (error) throw error;
};

// Изменение порядка модулей
export const reorderModules = async (
  modules: Array<{ id: string; order_num: number }>
): Promise<void> => {
  const updates = modules.map((m) =>
    supabase
      .from('admission_modules')
      .update({ order_num: m.order_num, updated_at: new Date().toISOString() })
      .eq('id', m.id)
  );

  const results = await Promise.all(updates);
  const errors = results.filter((r) => r.error);
  if (errors.length > 0) {
    throw errors[0].error;
  }
};

// ============ УРОКИ ============

// Получение урока со всеми деталями для админки
export const fetchLessonForAdmin = async (lessonId: string): Promise<AdmissionLesson | null> => {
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
    data.materials = (data.materials || []).sort(
      (a: AdmissionMaterial, b: AdmissionMaterial) => a.order_num - b.order_num
    );
    data.homework_items = (data.homework_items || []).sort(
      (a: AdmissionHomeworkItem, b: AdmissionHomeworkItem) => a.order_num - b.order_num
    );
  }

  return data;
};

// Создание урока
export const createLesson = async (
  data: Pick<AdmissionLesson, 'module_id' | 'name' | 'description' | 'video_url' | 'duration_minutes' | 'homework_duration_minutes'>
): Promise<AdmissionLesson> => {
  // Получаем максимальный order_num в модуле
  const { data: lessons } = await supabase
    .from('admission_lessons')
    .select('order_num')
    .eq('module_id', data.module_id)
    .order('order_num', { ascending: false })
    .limit(1);

  const maxOrder = lessons?.[0]?.order_num || 0;

  const { data: created, error } = await supabase
    .from('admission_lessons')
    .insert({
      module_id: data.module_id,
      name: data.name,
      description: data.description || null,
      video_url: data.video_url || null,
      duration_minutes: data.duration_minutes || 0,
      homework_duration_minutes: data.homework_duration_minutes || 0,
      order_num: maxOrder + 1,
      is_visible: true,
    })
    .select()
    .single();

  if (error) throw error;
  return created;
};

// Обновление урока
export const updateLesson = async (
  id: string,
  data: Partial<Pick<AdmissionLesson, 'name' | 'description' | 'video_url' | 'duration_minutes' | 'homework_duration_minutes' | 'is_visible' | 'order_num'>>
): Promise<AdmissionLesson> => {
  const { data: updated, error } = await supabase
    .from('admission_lessons')
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return updated;
};

// Удаление урока
export const deleteLesson = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('admission_lessons')
    .delete()
    .eq('id', id);

  if (error) throw error;
};

// Изменение порядка уроков в модуле
export const reorderLessons = async (
  lessons: Array<{ id: string; order_num: number }>
): Promise<void> => {
  const updates = lessons.map((l) =>
    supabase
      .from('admission_lessons')
      .update({ order_num: l.order_num, updated_at: new Date().toISOString() })
      .eq('id', l.id)
  );

  const results = await Promise.all(updates);
  const errors = results.filter((r) => r.error);
  if (errors.length > 0) {
    throw errors[0].error;
  }
};

// ============ МАТЕРИАЛЫ ============

// Загрузка материала
export const uploadMaterial = async (
  lessonId: string,
  file: File,
  data: Pick<AdmissionMaterial, 'name' | 'description' | 'material_type'>
): Promise<AdmissionMaterial> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${lessonId}/${Date.now()}-${file.name}`;
  const bucket = 'materials';

  // Загружаем файл
  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  // Получаем максимальный order_num
  const { data: materials } = await supabase
    .from('admission_materials')
    .select('order_num')
    .eq('lesson_id', lessonId)
    .order('order_num', { ascending: false })
    .limit(1);

  const maxOrder = materials?.[0]?.order_num || 0;

  // Создаем запись в БД
  const { data: created, error } = await supabase
    .from('admission_materials')
    .insert({
      lesson_id: lessonId,
      name: data.name,
      description: data.description || null,
      material_type: data.material_type,
      s3_bucket: bucket,
      s3_key: fileName,
      file_size: file.size,
      mime_type: file.type,
      order_num: maxOrder + 1,
    })
    .select()
    .single();

  if (error) throw error;
  return created;
};

// Обновление материала (только метаданные)
export const updateMaterial = async (
  id: string,
  data: Partial<Pick<AdmissionMaterial, 'name' | 'description' | 'material_type' | 'order_num'>>
): Promise<AdmissionMaterial> => {
  const { data: updated, error } = await supabase
    .from('admission_materials')
    .update(data)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return updated;
};

// Удаление материала
export const deleteMaterial = async (id: string): Promise<void> => {
  // Получаем информацию о файле
  const { data: material } = await supabase
    .from('admission_materials')
    .select('s3_bucket, s3_key')
    .eq('id', id)
    .single();

  if (material?.s3_bucket && material?.s3_key) {
    // Удаляем файл из storage
    await supabase.storage
      .from(material.s3_bucket)
      .remove([material.s3_key]);
  }

  // Удаляем запись из БД
  const { error } = await supabase
    .from('admission_materials')
    .delete()
    .eq('id', id);

  if (error) throw error;
};

// Изменение порядка материалов
export const reorderMaterials = async (
  materials: Array<{ id: string; order_num: number }>
): Promise<void> => {
  const updates = materials.map((m) =>
    supabase
      .from('admission_materials')
      .update({ order_num: m.order_num })
      .eq('id', m.id)
  );

  const results = await Promise.all(updates);
  const errors = results.filter((r) => r.error);
  if (errors.length > 0) {
    throw errors[0].error;
  }
};

// ============ ПУНКТЫ ДЗ ============

// Создание пункта ДЗ
export const createHomeworkItem = async (
  data: Pick<AdmissionHomeworkItem, 'lesson_id' | 'name' | 'description'>
): Promise<AdmissionHomeworkItem> => {
  // Получаем максимальный order_num
  const { data: items } = await supabase
    .from('admission_homework_items')
    .select('order_num')
    .eq('lesson_id', data.lesson_id)
    .order('order_num', { ascending: false })
    .limit(1);

  const maxOrder = items?.[0]?.order_num || 0;

  const { data: created, error } = await supabase
    .from('admission_homework_items')
    .insert({
      lesson_id: data.lesson_id,
      name: data.name,
      description: data.description || null,
      order_num: maxOrder + 1,
    })
    .select()
    .single();

  if (error) throw error;
  return created;
};

// Обновление пункта ДЗ
export const updateHomeworkItem = async (
  id: string,
  data: Partial<Pick<AdmissionHomeworkItem, 'name' | 'description' | 'order_num'>>
): Promise<AdmissionHomeworkItem> => {
  const { data: updated, error } = await supabase
    .from('admission_homework_items')
    .update(data)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return updated;
};

// Удаление пункта ДЗ
export const deleteHomeworkItem = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('admission_homework_items')
    .delete()
    .eq('id', id);

  if (error) throw error;
};

// Изменение порядка пунктов ДЗ
export const reorderHomeworkItems = async (
  items: Array<{ id: string; order_num: number }>
): Promise<void> => {
  const updates = items.map((i) =>
    supabase
      .from('admission_homework_items')
      .update({ order_num: i.order_num })
      .eq('id', i.id)
  );

  const results = await Promise.all(updates);
  const errors = results.filter((r) => r.error);
  if (errors.length > 0) {
    throw errors[0].error;
  }
};

// ============ SUBMISSIONS (проверка ДЗ) ============

export interface SubmissionWithDetails extends StudentHomeworkSubmission {
  homework_item?: AdmissionHomeworkItem & {
    lesson?: AdmissionLesson & {
      module?: AdmissionModule;
    };
  };
  student?: {
    id: string;
    first_name: string;
    last_name: string;
    middle_name: string | null;
    email: string;
  };
}

// Получение всех сабмитов для проверки (админ)
export const fetchAllSubmissions = async (
  status?: string
): Promise<SubmissionWithDetails[]> => {
  let query = supabase
    .from('student_homework_submissions')
    .select(`
      *,
      homework_item:admission_homework_items(
        *,
        lesson:admission_lessons(
          *,
          module:admission_modules(*)
        )
      ),
      student:profiles(id, first_name, last_name, middle_name, email)
    `)
    .order('submitted_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data || [];
};

// Получение сабмитов конкретного студента
export const fetchStudentSubmissionsAdmin = async (
  studentId: string
): Promise<SubmissionWithDetails[]> => {
  const { data, error } = await supabase
    .from('student_homework_submissions')
    .select(`
      *,
      homework_item:admission_homework_items(
        *,
        lesson:admission_lessons(
          *,
          module:admission_modules(*)
        )
      )
    `)
    .eq('student_id', studentId)
    .order('submitted_at', { ascending: false });

  if (error) throw error;
  return data || [];
};

// Обновление статуса сабмита (проверка ДЗ)
export const reviewSubmission = async (
  id: string,
  data: {
    status: 'approved' | 'needs_revision';
    admin_comment?: string;
    reviewed_by: string;
  }
): Promise<StudentHomeworkSubmission> => {
  const { data: updated, error } = await supabase
    .from('student_homework_submissions')
    .update({
      status: data.status,
      admin_comment: data.admin_comment || null,
      reviewed_at: new Date().toISOString(),
      reviewed_by: data.reviewed_by,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return updated;
};

// Получение подписанной ссылки для скачивания файла сабмита
export const getSubmissionFileUrl = async (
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

// Получение подписанной ссылки для скачивания материала
export const getMaterialFileUrl = async (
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

// Статистика по ДЗ
export interface HomeworkStats {
  total: number;
  pending_review: number;
  needs_revision: number;
  approved: number;
}

export const fetchHomeworkStats = async (): Promise<HomeworkStats> => {
  const { data, error } = await supabase
    .from('student_homework_submissions')
    .select('status');

  if (error) throw error;

  const submissions = data || [];
  return {
    total: submissions.length,
    pending_review: submissions.filter((s) => s.status === 'pending_review').length,
    needs_revision: submissions.filter((s) => s.status === 'needs_revision').length,
    approved: submissions.filter((s) => s.status === 'approved').length,
  };
};
