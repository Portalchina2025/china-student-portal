/**
 * Storage configuration re-export
 *
 * This module re-exports storage configuration from the shared config
 * to provide a convenient import path for storage-related modules.
 */

export type { BucketConfig } from '@/shared/config/storage';
export {
  ALLOWED_MIME_TYPES,
  BUCKETS,
  FILE_SIZE_LIMITS,
  getBucketConfig,
  getMaxFileSize,
  isMimeTypeAllowed,
  STORAGE_CONFIG,
  UPLOAD_CONFIG,
} from '@/shared/config/storage';
