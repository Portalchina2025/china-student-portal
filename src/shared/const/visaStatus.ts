// Visa status constants
export const VISA_STATUSES = [
  'not_started',
  'documents_collecting',
  'documents_submitted',
  'processing',
  'approved',
  'rejected'
] as const;

export type VisaStatus = (typeof VISA_STATUSES)[number];

export const VISA_STATUS_LABELS: Record<VisaStatus, string> = {
  not_started: 'Не начато',
  documents_collecting: 'Сбор документов',
  documents_submitted: 'Документы поданы',
  processing: 'На рассмотрении',
  approved: 'Одобрено',
  rejected: 'Отклонено'
};

