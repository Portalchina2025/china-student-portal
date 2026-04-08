import { supabase } from '@shared/api/supabase/client';
import { buildStudentHomeworkLink } from '@shared/lib/homeworkLinks';
import { getHomeworkReviewNotification } from '@shared/lib/notificationTemplates';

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

export interface HomeworkReviewEmailContext {
  studentId: string;
  homeworkItemId: string;
  lessonId: string;
  lessonName: string;
  moduleName?: string | null;
  status: 'approved' | 'needs_revision';
  adminComment?: string;
}

// Получение всех сабмитов для проверки (админ)
// Показываем только загруженные (исключаем not_uploaded — там нет файла для проверки)
// Используем !student_id для однозначности (есть также reviewed_by -> profiles)
export const fetchAllSubmissions = async (
  status?: string
): Promise<SubmissionWithDetails[]> => {
  let query = supabase
    .from('student_homework_submissions')
    .select(
      `
      *,
      homework_item:admission_homework_items(
        *,
        lesson:admission_lessons(
          *,
          module:admission_modules(*)
        )
      ),
      student:profiles!student_id(id, first_name, last_name, middle_name, email)
    `
    )
    .neq('status', 'not_uploaded')
    .order('submitted_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data || [];
};

export const fetchSubmissionById = async (
  submissionId: string
): Promise<SubmissionWithDetails | null> => {
  const { data, error } = await supabase
    .from('student_homework_submissions')
    .select(
      `
      *,
      homework_item:admission_homework_items(
        *,
        lesson:admission_lessons(
          *,
          module:admission_modules(*)
        )
      ),
      student:profiles!student_id(id, first_name, last_name, middle_name, email)
    `
    )
    .eq('id', submissionId)
    .maybeSingle();

  if (error) throw error;
  return data;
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

// История проверок ДЗ
export interface HomeworkReviewHistoryItem {
  id: string;
  submission_id: string;
  from_status: string | null;
  to_status: string;
  admin_comment: string | null;
  reviewed_by: string | null;
  reviewed_at: string;
  reviewer?: { first_name: string; last_name: string };
}

export const sendHomeworkReviewEmail = async (
  context: HomeworkReviewEmailContext
): Promise<void> => {
  const notification = getHomeworkReviewNotification(
    context.status,
    context.lessonName,
    context.moduleName || undefined,
    context.adminComment
  );

  const link = buildStudentHomeworkLink({
    lessonId: context.lessonId,
    homeworkItemId: context.homeworkItemId,
  });

  const { data, error } = await supabase.functions.invoke<{
    success: boolean;
    email_sent?: boolean;
    message?: string;
  }>('send-notification', {
    body: {
      user_id: context.studentId,
      entity_type: 'admission',
      entity_id: context.homeworkItemId,
      title: notification.title,
      message: notification.message,
      link,
      skip_database: true,
    },
  });

  if (error) throw error;
  if (data && data.email_sent === false) {
    throw new Error(data.message || 'Email студенту не был доставлен');
  }
};

export const fetchHomeworkReviewHistory = async (
  submissionId: string
): Promise<HomeworkReviewHistoryItem[]> => {
  const { data, error } = await supabase
    .from('homework_review_history')
    .select('*')
    .eq('submission_id', submissionId)
    .order('reviewed_at', { ascending: true });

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

// Статистика только по загруженным ДЗ (исключаем not_uploaded — нет файла для проверки)
export const fetchHomeworkStats = async (): Promise<HomeworkStats> => {
  const { data, error } = await supabase
    .from('student_homework_submissions')
    .select('status')
    .neq('status', 'not_uploaded');

  if (error) throw error;

  const submissions = data || [];
  return {
    total: submissions.length,
    pending_review: submissions.filter((s) => s.status === 'pending_review').length,
    needs_revision: submissions.filter((s) => s.status === 'needs_revision').length,
    approved: submissions.filter((s) => s.status === 'approved').length,
  };
};

// ============ ДОСТУП СТУДЕНТА К МОДУЛЯМ ============

export interface StudentModuleAccess {
  id: string;
  student_id: string;
  module_id: string;
  is_enabled: boolean;
  enabled_at: string | null;
  enabled_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ModuleAccessWithModule extends StudentModuleAccess {
  module?: AdmissionModule;
}

// Получение доступа студента к модулям
export const fetchStudentModuleAccess = async (
  studentId: string
): Promise<ModuleAccessWithModule[]> => {
  const { data, error } = await supabase
    .from('student_module_access')
    .select(`
      *,
      module:admission_modules(id, name, order_num, is_visible)
    `)
    .eq('student_id', studentId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
};

// Получение модулей с персональными настройками доступа для студента
export const fetchModulesWithStudentAccess = async (
  studentId: string
): Promise<Array<AdmissionModule & { personalAccess: boolean | null }>> => {
  // Получаем все модули
  const { data: modules, error: modulesError } = await supabase
    .from('admission_modules')
    .select('*')
    .order('order_num', { ascending: true });

  if (modulesError) throw modulesError;

  // Получаем персональные настройки студента
  const { data: access, error: accessError } = await supabase
    .from('student_module_access')
    .select('module_id, is_enabled')
    .eq('student_id', studentId);

  if (accessError) throw accessError;

  // Создаем map для быстрого поиска
  const accessMap = new Map(
    (access || []).map((a) => [a.module_id, a.is_enabled])
  );

  // Объединяем данные
  return (modules || []).map((module) => ({
    ...module,
    personalAccess: accessMap.has(module.id) ? accessMap.get(module.id)! : null,
  }));
};

// Установка доступа студента к модулю
export const setStudentModuleAccess = async (
  studentId: string,
  moduleId: string,
  isEnabled: boolean,
  adminId: string
): Promise<StudentModuleAccess> => {
  // Проверяем, есть ли уже запись
  const { data: existing } = await supabase
    .from('student_module_access')
    .select('id')
    .eq('student_id', studentId)
    .eq('module_id', moduleId)
    .single();

  if (existing) {
    // Обновляем
    const { data, error } = await supabase
      .from('student_module_access')
      .update({
        is_enabled: isEnabled,
        enabled_at: new Date().toISOString(),
        enabled_by: adminId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    // Создаем новую запись
    const { data, error } = await supabase
      .from('student_module_access')
      .insert({
        student_id: studentId,
        module_id: moduleId,
        is_enabled: isEnabled,
        enabled_at: new Date().toISOString(),
        enabled_by: adminId,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};

// Удаление персональной настройки (возврат к глобальной видимости)
export const removeStudentModuleAccess = async (
  studentId: string,
  moduleId: string
): Promise<void> => {
  const { error } = await supabase
    .from('student_module_access')
    .delete()
    .eq('student_id', studentId)
    .eq('module_id', moduleId);

  if (error) throw error;
};

// ============ ЗАГРУЗКА ДЗ АДМИНОМ ЗА СТУДЕНТА ============

export const adminUploadHomeworkForStudent = async (
  studentId: string,
  homeworkItemId: string,
  file: File
): Promise<StudentHomeworkSubmission> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${studentId}/${homeworkItemId}-admin-${Date.now()}.${fileExt}`;
  const bucket = 'homework';

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(fileName, file, { cacheControl: '3600', upsert: false });
  if (uploadError) throw uploadError;

  const { data: existing } = await supabase
    .from('student_homework_submissions')
    .select('id, status')
    .eq('student_id', studentId)
    .eq('homework_item_id', homeworkItemId)
    .single();

  const submissionData = {
    file_name: file.name,
    s3_bucket: bucket,
    s3_key: fileName,
    file_size: file.size,
    mime_type: file.type,
    status: 'pending_review' as const,
    admin_comment: null,
    submitted_at: new Date().toISOString(),
    reviewed_at: null,
    reviewed_by: null,
  };

  if (existing) {
    const { data, error } = await supabase
      .from('student_homework_submissions')
      .update({ ...submissionData, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase
      .from('student_homework_submissions')
      .insert({ student_id: studentId, homework_item_id: homeworkItemId, ...submissionData })
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};
