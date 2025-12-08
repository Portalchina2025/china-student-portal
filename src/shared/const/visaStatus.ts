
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

export const VISA_STEPS = [
  { value: 1, label: 'Сбор документов' },
  { value: 2, label: 'Ожидание одобрения' },
  { value: 3, label: 'Запрос доп. документов' },
  { value: 4, label: 'Подача документов' },
  { value: 5, label: 'Документы в посольстве' },
  { value: 6, label: 'Паспорт получен' },
] as const;

export type VisaStep = (typeof VISA_STEPS)[number]['value'];

export const VISA_STEP_LABELS: Record<VisaStep, string> = {
  1: 'Сбор документов',
  2: 'Ожидание одобрения',
  3: 'Запрос доп. документов',
  4: 'Подача документов',
  5: 'Документы в посольстве',
  6: 'Паспорт получен',
};

export function getVisaStepLabel(step: number): string {
  return VISA_STEP_LABELS[step as VisaStep] || 'Неизвестно';
}

