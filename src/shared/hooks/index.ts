/**
 * Public API for shared hooks
 *
 * This module exports all shared hooks used across the application.
 * Import from this file to access any shared hook.
 *
 * @example
 * ```typescript
 * import { useFileUpload, useFileDownload, useFileDelete } from '@/shared/hooks';
 * ```
 */

export { useFileDelete } from './useFileDelete';
export { useFileDownload } from './useFileDownload';
export { useFileUpload } from './useFileUpload';
