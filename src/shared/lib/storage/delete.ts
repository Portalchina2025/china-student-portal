/**
 * File deletion utilities
 *
 * This module provides functions for deleting files from storage
 * with rollback support for database operations.
 */

import { bucket } from './client';
import { createStorageError, STORAGE_ERROR_CODES } from './errors';

import type { DeleteOptions, FileDeleteResult, StorageBucket } from '@/shared/types';

/**
 * Deletes a file from storage
 * @param options - Delete options
 * @returns Delete result
 */
export async function deleteFile(options: DeleteOptions): Promise<FileDeleteResult> {
  const { bucket: bucketName, path } = options;

  try {
    const { error } = await bucket(bucketName).remove([path]);

    if (error) {
      throw createStorageError(error, { bucketName, path });
    }

    return {
      success: true,
    };
  } catch (error) {
    const storageError = createStorageError(error, { bucketName, path });
    return {
      success: false,
      error: storageError.message,
    };
  }
}

/**
 * Deletes a file with rollback support
 *
 * This function should be used when deleting a file that has a corresponding
 * database record. If the database deletion fails after the file is deleted,
 * you should handle the rollback on the application level.
 *
 * @param options - Delete options
 * @param onBeforeDelete - Callback to execute before deleting the file (e.g., delete DB record)
 * @returns Delete result
 */
export async function deleteFileWithRollback(
  options: DeleteOptions,
  onBeforeDelete?: () => Promise<void>
): Promise<FileDeleteResult> {
  const { bucket: bucketName, path } = options;

  try {

    if (onBeforeDelete) {
      await onBeforeDelete();
    }

    const result = await deleteFile(options);

    if (!result.success) {
      throw createStorageError(
        new Error(result.error || 'Не удалось удалить файл'),
        STORAGE_ERROR_CODES.DELETE_FAILED,
        undefined,
        { bucketName, path }
      );
    }

    return {
      success: true,
    };
  } catch (error) {
    const storageError = createStorageError(error, { bucketName, path });
    return {
      success: false,
      error: storageError.message,
    };
  }
}

/**
 * Deletes multiple files from storage
 * @param bucketName - The bucket name
 * @param paths - Array of file paths to delete
 * @returns Delete result
 */
export async function deleteMultipleFiles(
  bucketName: StorageBucket,
  paths: string[]
): Promise<FileDeleteResult> {
  try {
    if (paths.length === 0) {
      return {
        success: true,
      };
    }

    const { error } = await bucket(bucketName).remove(paths);

    if (error) {
      throw createStorageError(error, { bucketName, paths });
    }

    return {
      success: true,
    };
  } catch (error) {
    const storageError = createStorageError(error, { bucketName, paths });
    return {
      success: false,
      error: storageError.message,
    };
  }
}

/**
 * Deletes all files in a folder (prefix)
 * @param bucketName - The bucket name
 * @param folderPath - The folder path (prefix)
 * @returns Delete result
 */
export async function deleteFolder(
  bucketName: StorageBucket,
  folderPath: string
): Promise<FileDeleteResult> {
  try {

    const { data: files, error: listError } = await bucket(bucketName).list(folderPath);

    if (listError) {
      throw createStorageError(listError, { bucketName, folderPath });
    }

    if (!files || files.length === 0) {

      return {
        success: true,
      };
    }

    const paths = files.map((file) => `${folderPath}/${file.name}`);

    return deleteMultipleFiles(bucketName, paths);
  } catch (error) {
    const storageError = createStorageError(error, { bucketName, folderPath });
    return {
      success: false,
      error: storageError.message,
    };
  }
}

/**
 * Checks if a file exists before attempting to delete it
 * @param bucketName - The bucket name
 * @param path - The file path
 * @returns True if the file exists
 */
export async function fileExists(bucketName: StorageBucket, path: string): Promise<boolean> {
  try {
    const { data, error } = await bucket(bucketName).list(
      path.split('/').slice(0, -1).join('/'),
      {
        search: path.split('/').pop(),
      }
    );

    if (error) {
      return false;
    }

    return !!data && data.length > 0;
  } catch (error) {
    return false;
  }
}

/**
 * Safely deletes a file (checks existence first)
 * @param options - Delete options
 * @returns Delete result
 */
export async function safeDeleteFile(options: DeleteOptions): Promise<FileDeleteResult> {
  const { bucket: bucketName, path } = options;

  const exists = await fileExists(bucketName, path);

  if (!exists) {

    return {
      success: true,
    };
  }

  return deleteFile(options);
}
