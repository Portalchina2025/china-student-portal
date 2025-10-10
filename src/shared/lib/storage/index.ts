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

// Client
export { storageClient, bucket, bucketExists, getPublicUrl, getSignedUrl, listFiles, getFileMetadata } from './client';

// Errors
export {
  StorageError,
  STORAGE_ERROR_CODES,
  isStorageError,
  createStorageError,
  getErrorMessage,
} from './errors';
export type { StorageErrorCode } from './errors';

// Upload
export {
  uploadFile,
  uploadFileWithRetry,
  uploadMultipleFiles,
  replaceFile,
} from './upload';

// Download
export {
  downloadFile,
  getDownloadUrl,
  downloadFileFromUrl,
  downloadMultipleFilesAsZip,
  openFileInNewTab,
} from './download';

// Delete
export {
  deleteFile,
  deleteFileWithRollback,
  deleteMultipleFiles,
  deleteFolder,
  fileExists,
  safeDeleteFile,
} from './delete';

// Config
export {
  FILE_SIZE_LIMITS,
  ALLOWED_MIME_TYPES,
  UPLOAD_CONFIG,
  BUCKETS,
  STORAGE_CONFIG,
  getBucketConfig,
  isMimeTypeAllowed,
  getMaxFileSize,
} from './config';
export type { BucketConfig } from './config';
