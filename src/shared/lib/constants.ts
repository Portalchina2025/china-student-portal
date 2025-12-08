/**
 * Константы приложения - единый источник истины для статусов, ролей и типов
 * Следует принципу DRY - не дублируем строковые литералы по коду
 */

export const USER_ROLES = {
  STUDENT: 'student',
  ADMIN: 'admin',
} as const;

export type UserRole = typeof USER_ROLES[keyof typeof USER_ROLES];

export const APPLICATION_STATUSES = {
  PENDING: 'pending',
  DOCUMENTS_REQUESTED: 'documents_requested',
  DOCUMENTS_ACCEPTED: 'documents_accepted',
  PRELIMINARY_ADMISSION: 'preliminary_admission',
  INVITATION_RECEIVED: 'invitation_received',
  REJECTED: 'rejected',
} as const;

export type ApplicationStatus = typeof APPLICATION_STATUSES[keyof typeof APPLICATION_STATUSES];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  [APPLICATION_STATUSES.PENDING]: 'Ожидает рассмотрения',
  [APPLICATION_STATUSES.DOCUMENTS_REQUESTED]: 'Запрошены документы',
  [APPLICATION_STATUSES.DOCUMENTS_ACCEPTED]: 'Документы приняты',
  [APPLICATION_STATUSES.PRELIMINARY_ADMISSION]: 'Предварительное зачисление',
  [APPLICATION_STATUSES.INVITATION_RECEIVED]: 'Приглашение получено',
  [APPLICATION_STATUSES.REJECTED]: 'Отклонено',
};

export const APPLICATION_STATUS_VARIANTS: Record<ApplicationStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  [APPLICATION_STATUSES.PENDING]: 'secondary',
  [APPLICATION_STATUSES.DOCUMENTS_REQUESTED]: 'outline',
  [APPLICATION_STATUSES.DOCUMENTS_ACCEPTED]: 'default',
  [APPLICATION_STATUSES.PRELIMINARY_ADMISSION]: 'default',
  [APPLICATION_STATUSES.INVITATION_RECEIVED]: 'default',
  [APPLICATION_STATUSES.REJECTED]: 'destructive',
};

export const DOCUMENT_TYPES = {
  PASSPORT: 'passport',
  CERTIFICATE: 'certificate',
  STUDY_REFERENCE: 'study_reference',
  CRIMINAL_RECORD: 'criminal_record',
  PHOTO: 'photo',
  MEDICAL: 'medical',
  MOTIVATION_LETTER: 'motivation_letter',
  RECOMMENDATION: 'recommendation',
  LANGUAGE_CERT: 'language_cert',
  PORTFOLIO: 'portfolio',
  INVITATION: 'invitation',
  OTHER: 'other',
} as const;

export type DocumentType = typeof DOCUMENT_TYPES[keyof typeof DOCUMENT_TYPES];

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  [DOCUMENT_TYPES.PASSPORT]: 'Паспорт',
  [DOCUMENT_TYPES.CERTIFICATE]: 'Сертификат',
  [DOCUMENT_TYPES.STUDY_REFERENCE]: 'Справка об обучении',
  [DOCUMENT_TYPES.CRIMINAL_RECORD]: 'Справка о несудимости',
  [DOCUMENT_TYPES.PHOTO]: 'Фотография',
  [DOCUMENT_TYPES.MEDICAL]: 'Медицинская справка',
  [DOCUMENT_TYPES.MOTIVATION_LETTER]: 'Мотивационное письмо',
  [DOCUMENT_TYPES.RECOMMENDATION]: 'Рекомендательное письмо',
  [DOCUMENT_TYPES.LANGUAGE_CERT]: 'Языковой сертификат',
  [DOCUMENT_TYPES.PORTFOLIO]: 'Портфолио',
  [DOCUMENT_TYPES.INVITATION]: 'Приглашение',
  [DOCUMENT_TYPES.OTHER]: 'Другое',
};

export const QUERY_CONFIG = {

  STALE_TIME: 5 * 60 * 1000,

  CACHE_TIME: 10 * 60 * 1000,

  REFETCH_INTERVAL: 30 * 1000,
} as const;

export const LIMITS = {

  MAX_FILE_SIZE: 10 * 1024 * 1024,

  MAX_FILES_COUNT: 5,

  PAGE_SIZE: 20,
} as const;
