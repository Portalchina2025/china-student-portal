/**
 * Public API for file entity utilities
 *
 * This module exports all file entity utility functions.
 *
 * @example
 * ```typescript
 * import { getDocumentMetadata, validateDocumentAccess } from '@/entities/file/lib';
 * ```
 */

// Metadata functions
export {
  getDocumentMetadata,
  getUsefulFileMetadata,
  getFileMetadata,
  getUserDocuments,
  getActiveUsefulFiles,
} from './getFileMetadata';

// Access validation functions
export {
  validateDocumentAccess,
  validateUsefulFileAccess,
  validateUploadAccess,
  validateDeleteAccess,
  getCurrentUserId,
} from './validateFileAccess';
