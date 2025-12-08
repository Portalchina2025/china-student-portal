// Application status constants
export const APPLICATION_STATUSES = [
  'pending',
  'review',
  'documents_requested',
  'documents_submitted',
  'interview_scheduled',
  'interview_completed',
  'invitation_received',
  'rejected',
  'withdrawn'
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'На рассмотрении',
  review: 'Проверка',
  documents_requested: 'Запрошены документы',
  documents_submitted: 'Документы отправлены',
  interview_scheduled: 'Собеседование назначено',
  interview_completed: 'Собеседование пройдено',
  invitation_received: 'Приглашение получено',
  rejected: 'Отклонено',
  withdrawn: 'Отозвано'
};

export const APPLICATION_STATUS_COLORS: Record<ApplicationStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  review: 'bg-blue-100 text-blue-800',
  documents_requested: 'bg-orange-100 text-orange-800',
  documents_submitted: 'bg-indigo-100 text-indigo-800',
  interview_scheduled: 'bg-purple-100 text-purple-800',
  interview_completed: 'bg-cyan-100 text-cyan-800',
  invitation_received: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  withdrawn: 'bg-gray-100 text-gray-800'
};

