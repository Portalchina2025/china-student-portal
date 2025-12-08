/**
 * Public API for file entity utilities
 *
 * This module exports all file entity utility functions.
 *
 * @example
 * ```typescript
 * import { getDocumentMetadata, validateDocumentAccess } from '@entities/file/lib';
 * ```
 */

// Metadata functions
export {
  getActiveUsefulFiles,
  getDocumentMetadata,
  getFileMetadata,
  getUsefulFileMetadata,
  getUserDocuments,
} from './getFileMetadata';

// Access validation functions
export {
  getCurrentUserId,
  validateDeleteAccess,
  validateDocumentAccess,
  validateUploadAccess,
  validateUsefulFileAccess,
} from './validateFileAccess';
