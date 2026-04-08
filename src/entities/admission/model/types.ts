// Статусы домашнего задания
export type HomeworkStatus = 'not_uploaded' | 'pending_review' | 'needs_revision' | 'approved';

// Информация о статусе ДЗ для UI
export interface HomeworkStatusInfo {
  label: string;
  caption: string;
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

export type HomeworkTimelineEventType =
  | 'submitted'
  | 'resubmitted'
  | 'removed'
  | 'approved'
  | 'needs_revision';

export interface HomeworkTimelineEvent {
  id: string;
  submission_id: string;
  actor_id: string | null;
  actor_role: 'student' | 'admin' | null;
  event_type: HomeworkTimelineEventType;
  from_status: HomeworkStatus | null;
  to_status: HomeworkStatus | null;
  admin_comment: string | null;
  file_name: string | null;
  created_at: string;
  actor?: {
    first_name: string | null;
    last_name: string | null;
  } | null;
}

export interface HomeworkTimelineEventInfo {
  label: string;
  description: string;
  color: string;
  bgColor: string;
  borderColor: string;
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
        caption: 'Домашнее задание ещё не отправлено',
        color: 'text-gray-600',
        bgColor: 'bg-gray-100',
        borderColor: 'border-gray-300',
      };
    case 'pending_review':
      return {
        label: 'На проверке',
        caption: 'Ожидает проверки куратором',
        color: 'text-orange-600',
        bgColor: 'bg-orange-100',
        borderColor: 'border-orange-300',
      };
    case 'needs_revision':
      return {
        label: 'На доработке',
        caption: 'Требуется доработка по комментариям куратора',
        color: 'text-red-600',
        bgColor: 'bg-red-100',
        borderColor: 'border-red-300',
      };
    case 'approved':
      return {
        label: 'Готово',
        caption: 'Домашнее задание принято',
        color: 'text-green-600',
        bgColor: 'bg-green-100',
        borderColor: 'border-green-300',
      };
    default:
      return {
        label: 'Неизвестно',
        caption: '',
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

export const getHomeworkTimelineEventInfo = (
  eventType: HomeworkTimelineEventType
): HomeworkTimelineEventInfo => {
  switch (eventType) {
    case 'submitted':
      return {
        label: 'Отправлено на проверку',
        description: 'Студент загрузил домашнее задание',
        color: 'text-orange-700',
        bgColor: 'bg-orange-100',
        borderColor: 'border-orange-200',
      };
    case 'resubmitted':
      return {
        label: 'Отправлено повторно',
        description: 'Студент загрузил исправленную версию',
        color: 'text-blue-700',
        bgColor: 'bg-blue-100',
        borderColor: 'border-blue-200',
      };
    case 'removed':
      return {
        label: 'Файл удален',
        description: 'Текущая отправка удалена',
        color: 'text-gray-700',
        bgColor: 'bg-gray-100',
        borderColor: 'border-gray-200',
      };
    case 'approved':
      return {
        label: 'Принято',
        description: 'Куратор утвердил домашнее задание',
        color: 'text-green-700',
        bgColor: 'bg-green-100',
        borderColor: 'border-green-200',
      };
    case 'needs_revision':
      return {
        label: 'На доработку',
        description: 'Куратор отправил работу на доработку',
        color: 'text-red-700',
        bgColor: 'bg-red-100',
        borderColor: 'border-red-200',
      };
    default:
      return {
        label: 'Событие',
        description: '',
        color: 'text-gray-700',
        bgColor: 'bg-gray-100',
        borderColor: 'border-gray-200',
      };
  }
};
