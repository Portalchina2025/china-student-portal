export const DOCUMENT_TYPES = [
  { value: 'passport', label: 'Загран. паспорт' },
  { value: 'certificate', label: 'Аттестат' },
  { value: 'study_reference', label: 'Справка об обучении' },
  { value: 'criminal_record', label: 'Справка о несудимости' },
  { value: 'photo', label: 'Фотография 3х4' },
  { value: 'medical', label: 'Медицинская справка' },
  { value: 'language_cert', label: 'Сертификат о владении языком' },
  { value: 'recommendation', label: 'Рекомендательные письма' },
  { value: 'motivation_letter', label: 'Мотивационное письмо' },
  { value: 'portfolio', label: 'Портфолио' },
  { value: 'application_form', label: 'Application Form (Анкета)' },
  { value: 'other', label: 'Другое' },
] as const;

export type DocumentType = (typeof DOCUMENT_TYPES)[number]['value'];

export const REQUIRED_DOCUMENTS = [
  { type: 'passport', label: 'Загран. паспорт', multiple: false },
  { type: 'certificate', label: 'Аттестат', multiple: false },
  { type: 'study_reference', label: 'Справка об обучении', multiple: false },
  { type: 'criminal_record', label: 'Справка о несудимости', multiple: false },
  { type: 'photo', label: 'Фотография 3х4', multiple: false },
  { type: 'medical', label: 'Медицинская справка', multiple: false },
  { type: 'language_cert', label: 'Сертификат о владении языком', multiple: false },
  { type: 'recommendation', label: 'Рекомендательные письма', multiple: true },
  { type: 'motivation_letter', label: 'Мотивационное письмо', multiple: false },
  { type: 'portfolio', label: 'Портфолио', multiple: true },
  { type: 'application_form', label: 'Application Form (Анкета)', multiple: false },
  { type: 'other', label: 'Другое', multiple: true },
] as const;

export const DOCUMENT_TYPE_LABEL: Record<DocumentType, string> = {
  passport: 'Загран. паспорт',
  certificate: 'Аттестат',
  study_reference: 'Справка об обучении',
  criminal_record: 'Справка о несудимости',
  photo: 'Фотография 3х4',
  medical: 'Медицинская справка',
  language_cert: 'Сертификат о владении языком',
  recommendation: 'Рекомендательные письма',
  motivation_letter: 'Мотивационное письмо',
  portfolio: 'Портфолио',
  application_form: 'Application Form (Анкета)',
  other: 'Другое',
};

