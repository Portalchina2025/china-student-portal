// Статусы домашнего задания
export type HomeworkStatus = 'not_uploaded' | 'pending_review' | 'needs_revision' | 'approved';

// Информация о статусе ДЗ для UI
export interface HomeworkStatusInfo {
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

// Модуль курса
export interface AdmissionModule {
  id: string;
  name: string;
  description: string | null;
  goal: string | null;
  order_num: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
  lessons?: AdmissionLesson[];
}

// Урок внутри модуля
export interface AdmissionLesson {
  id: string;
  module_id: string;
  name: string;
  description: string | null;
  video_url: string | null;
  duration_minutes: number;
  homework_duration_minutes: number;
  order_num: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
  module?: AdmissionModule;
  materials?: AdmissionMaterial[];
  homework_items?: AdmissionHomeworkItem[];
}

// Материал урока (инструкция, шаблон)
export interface AdmissionMaterial {
  id: string;
  lesson_id: string;
  name: string;
  description: string | null;
  material_type: 'instruction' | 'template' | 'example' | 'other';
  s3_bucket: string;
  s3_key: string;
  file_size: number | null;
  mime_type: string | null;
  order_num: number;
  created_at: string;
}

// Пункт домашнего задания
export interface AdmissionHomeworkItem {
  id: string;
  lesson_id: string;
  name: string;
  description: string | null;
  order_num: number;
  created_at: string;
  submission?: StudentHomeworkSubmission;
}

// Прогресс студента по уроку
export interface StudentLessonProgress {
  id: string;
  student_id: string;
  lesson_id: string;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

// Загруженное студентом ДЗ
export interface StudentHomeworkSubmission {
  id: string;
  student_id: string;
  homework_item_id: string;
  status: HomeworkStatus;
  file_name: string | null;
  s3_bucket: string | null;
  s3_key: string | null;
  file_size: number | null;
  mime_type: string | null;
  admin_comment: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
}

// Модуль с информацией о прогрессе
export interface ModuleWithProgress extends AdmissionModule {
  totalLessons: number;
  completedLessons: number;
}

// Урок с полной информацией для отображения
export interface LessonWithDetails extends AdmissionLesson {
  overallStatus: HomeworkStatus;
}

// Статистика курса
export interface CourseProgress {
  totalLessons: number;
  completedLessons: number;
  totalHomeworkItems: number;
  approvedHomeworkItems: number;
  progressPercent: number;
}

// Персональный доступ студента к модулю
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

// Модуль с информацией о персональном доступе студента
export interface ModuleWithAccess extends AdmissionModule {
  personalAccess: boolean | null; // null = используется глобальная настройка
}

// Вспомогательные функции для статусов
export const getHomeworkStatusInfo = (status: HomeworkStatus): HomeworkStatusInfo => {
  switch (status) {
    case 'not_uploaded':
      return {
        label: 'Не загружено',
        color: 'text-gray-600',
        bgColor: 'bg-gray-100',
        borderColor: 'border-gray-300',
      };
    case 'pending_review':
      return {
        label: 'На проверке',
        color: 'text-orange-600',
        bgColor: 'bg-orange-100',
        borderColor: 'border-orange-300',
      };
    case 'needs_revision':
      return {
        label: 'На доработке',
        color: 'text-red-600',
        bgColor: 'bg-red-100',
        borderColor: 'border-red-300',
      };
    case 'approved':
      return {
        label: 'Утверждено',
        color: 'text-green-600',
        bgColor: 'bg-green-100',
        borderColor: 'border-green-300',
      };
    default:
      return {
        label: 'Неизвестно',
        color: 'text-gray-600',
        bgColor: 'bg-gray-100',
        borderColor: 'border-gray-300',
      };
  }
};

export const getMaterialTypeLabel = (type: string): string => {
  switch (type) {
    case 'instruction':
      return 'Инструкция';
    case 'template':
      return 'Шаблон';
    case 'example':
      return 'Пример';
    default:
      return 'Материал';
  }
};
