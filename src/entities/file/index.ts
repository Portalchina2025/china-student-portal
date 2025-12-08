/**
 * Public API for file entity
 *
 * This is the main entry point for the file entity.
 * All imports from the file entity should go through this file.
 *
 * @example
 * ```typescript
 * import { FileMetadata, getDocumentMetadata, validateDocumentAccess } from '@entities/file';
 * ```
 */

// Re-export everything from model
export * from './model';

// Re-export everything from lib
export * from './lib';

// Re-export hooks
export { useUsefulFiles } from './model/useUsefulFiles';
