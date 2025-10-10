/**
 * Storage configuration re-export
 *
 * This module re-exports storage configuration from the shared config
 * to provide a convenient import path for storage-related modules.
 */

export {
  FILE_SIZE_LIMITS,
  ALLOWED_MIME_TYPES,
  UPLOAD_CONFIG,
  BUCKETS,
  STORAGE_CONFIG,
  getBucketConfig,
  isMimeTypeAllowed,
  getMaxFileSize,
} from '@/shared/config/storage';

export type { BucketConfig } from '@/shared/config/storage';
