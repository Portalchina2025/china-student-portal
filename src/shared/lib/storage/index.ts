/**
 * Public API for storage operations
 *
 * This module exports all storage-related functions and utilities.
 * Import from this file to access any storage operation.
 *
 * @example
 * ```typescript
 * import { uploadFileWithRetry, downloadFile, deleteFile } from '@/shared/lib/storage';
 * ```
 */

export { bucket, bucketExists, getFileMetadata,getPublicUrl, getSignedUrl, listFiles, storageClient } from './client';

export type { StorageErrorCode } from './errors';
export {
  createStorageError,
  getErrorMessage,
  isStorageError,
  STORAGE_ERROR_CODES,
  StorageError,
} from './errors';

export {
  replaceFile,
  uploadFile,
  uploadFileWithRetry,
  uploadMultipleFiles,
} from './upload';

export {
  downloadFile,
  downloadFileFromUrl,
  downloadMultipleFilesAsZip,
  getDownloadUrl,
  openFileInNewTab,
} from './download';

export {
  deleteFile,
  deleteFileWithRollback,
  deleteFolder,
  deleteMultipleFiles,
  fileExists,
  safeDeleteFile,
} from './delete';

export type { BucketConfig } from './config';
export {
  ALLOWED_MIME_TYPES,
  BUCKETS,
  FILE_SIZE_LIMITS,
  getBucketConfig,
  getMaxFileSize,
  isMimeTypeAllowed,
  STORAGE_CONFIG,
  UPLOAD_CONFIG,
} from './config';
