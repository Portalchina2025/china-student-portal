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

export {
  FILE_SIZE_LIMITS,
  ALLOWED_MIME_TYPES,
  UPLOAD_CONFIG,
  BUCKETS,
  STORAGE_CONFIG,
  getBucketConfig,
  isMimeTypeAllowed,
  getMaxFileSize,
} from './storage';

export type { BucketConfig } from './storage';
