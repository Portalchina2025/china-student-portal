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

export type { FileValidationOptions } from './fileValidation';
export {
  formatFileSize,
  generateUniqueFileName,
  getFileExtension,
  getValidationErrorMessage,
  isDocumentFile,
  isImageFile,
  sanitizeFileName,
  validateDocumentFile,
  validateFile,
  validateFileExtension,
  validateFileMimeType,
  validateFileSize,
  validateImageFile,
  validateMultipleFiles,
} from './fileValidation';
