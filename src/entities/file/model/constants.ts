/**
 * File entity constants
 *
 * This module re-exports storage configuration constants
 * for use within the file entity.
 */

import { STORAGE_CONFIG } from '@/shared/config';

/**
 * Re-export allowed MIME types
 */
export const ALLOWED_MIME_TYPES = STORAGE_CONFIG.ALLOWED_MIME_TYPES;

/**
 * Re-export file size limits
 */
export const MAX_FILE_SIZE = STORAGE_CONFIG.FILE_SIZE_LIMITS.MAX_FILE_SIZE;
export const MAX_IMAGE_SIZE = STORAGE_CONFIG.FILE_SIZE_LIMITS.MAX_IMAGE_SIZE;
export const MAX_DOCUMENT_SIZE = STORAGE_CONFIG.FILE_SIZE_LIMITS.MAX_DOCUMENT_SIZE;

/**
 * File category labels in Russian
 */
export const FILE_CATEGORY_LABELS: Record<string, string> = {
  passport: 'Паспорт',
  certificate: 'Сертификат',
  photo: 'Фотография',
  medical: 'Медицинская справка',
  motivation_letter: 'Мотивационное письмо',
  recommendation: 'Рекомендательное письмо',
  language_cert: 'Языковой сертификат',
  visa_checklist: 'Чек-лист визы',
  currency_guide: 'Гид по обмену валют',
  useful_file: 'Полезный файл',
  other: 'Другое',
};

/**
 * Useful file categories
 */
export const USEFUL_FILE_CATEGORIES = [
  'guides', // Руководства
  'forms', // Формы и бланки
  'regulations', // Правила и положения
  'schedules', // Расписания
  'other', // Прочее
] as const;

/**
 * Category labels for useful files
 */
export const USEFUL_FILE_CATEGORY_LABELS: Record<string, string> = {
  guides: 'Руководства',
  forms: 'Формы и бланки',
  regulations: 'Правила и положения',
  schedules: 'Расписания',
  other: 'Прочее',
};
