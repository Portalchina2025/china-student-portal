/**
 * Public API for shared configuration
 *
 * This module exports all configuration settings for the application.
 * Import from this file to access any configuration.
 *
 * @example
 * ```typescript
 * import { STORAGE_CONFIG, getBucketConfig, isMimeTypeAllowed } from '@/shared/config';
 * ```
 */

export type { BucketConfig } from './storage';
export {
  ALLOWED_MIME_TYPES,
  BUCKETS,
  FILE_SIZE_LIMITS,
  getBucketConfig,
  getMaxFileSize,
  isMimeTypeAllowed,
  STORAGE_CONFIG,
  UPLOAD_CONFIG,
} from './storage';
