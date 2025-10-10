/**
 * Public API for shared types
 *
 * This module exports all shared types used across the application.
 * Import from this file to access any shared type.
 *
 * @example
 * ```typescript
 * import { UploadOptions, StorageBucket, FileUploadResult } from '@/shared/types';
 * ```
 */

export type {
  StorageBucket,
  UploadProgress,
  UploadOptions,
  DownloadOptions,
  DeleteOptions,
  FileUploadResult,
  FileDownloadResult,
  FileDeleteResult,
  FileValidationResult,
  AllowedMimeTypes,
} from './files';
