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

export * from './model';

export * from './lib';

export { useUsefulFiles } from './model/useUsefulFiles';
