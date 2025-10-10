/**
 * Public API for validation utilities
 *
 * This module exports all validation-related functions.
 * Import from this file to access any validation utility.
 *
 * @example
 * ```typescript
 * import { validateFile, validateImageFile, formatFileSize } from '@/shared/lib/validation';
 * ```
 */

export {
  validateFileSize,
  validateFileMimeType,
  validateFileExtension,
  validateFile,
  validateImageFile,
  validateDocumentFile,
  formatFileSize,
  getFileExtension,
  isImageFile,
  isDocumentFile,
  validateMultipleFiles,
  getValidationErrorMessage,
  sanitizeFileName,
  generateUniqueFileName,
} from './fileValidation';

export type { FileValidationOptions } from './fileValidation';
