/**
 * Public API for file entity model
 *
 * This module exports all file entity types and constants.
 *
 * @example
 * ```typescript
 * import { FileMetadata, FileCategory, FILE_CATEGORY_LABELS } from '@entities/file/model';
 * ```
 */

export type {
  DocumentMetadata,
  FileAccessResult,
  FileDownloadInfo,
  FileMetadata,
  FileQueryOptions,
  FileStatistics,
  FileUploadWithMetadata,
  UsefulFileMetadata,
} from './types';
export { FileCategory } from './types';

export {
  ALLOWED_MIME_TYPES,
  FILE_CATEGORY_LABELS,
  MAX_DOCUMENT_SIZE,
  MAX_FILE_SIZE,
  MAX_IMAGE_SIZE,
  USEFUL_FILE_CATEGORIES,
  USEFUL_FILE_CATEGORY_LABELS,
} from './constants';
