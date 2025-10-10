/**
 * Public API for file entity model
 *
 * This module exports all file entity types and constants.
 *
 * @example
 * ```typescript
 * import { FileMetadata, FileCategory, FILE_CATEGORY_LABELS } from '@/entities/file/model';
 * ```
 */

// Types
export type {
  FileMetadata,
  DocumentMetadata,
  UsefulFileMetadata,
  FileUploadWithMetadata,
  FileAccessResult,
  FileDownloadInfo,
  FileQueryOptions,
  FileStatistics,
} from './types';

export { FileCategory } from './types';

// Constants
export {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_SIZE,
  MAX_DOCUMENT_SIZE,
  FILE_CATEGORY_LABELS,
  USEFUL_FILE_CATEGORIES,
  USEFUL_FILE_CATEGORY_LABELS,
} from './constants';
