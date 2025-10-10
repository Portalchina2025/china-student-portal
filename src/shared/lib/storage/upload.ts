/**
 * File upload utilities
 *
 * This module provides functions for uploading files to storage
 * with progress tracking and retry logic.
 */

import type { UploadOptions, FileUploadResult } from '@/shared/types';
import { bucket, getPublicUrl } from './client';
import { createStorageError, STORAGE_ERROR_CODES } from './errors';
import { UPLOAD_CONFIG, getBucketConfig } from './config';

/**
 * Calculates exponential backoff delay
 * @param attempt - The current attempt number (0-indexed)
 * @returns Delay in milliseconds
 */
function calculateBackoffDelay(attempt: number): number {
  return UPLOAD_CONFIG.RETRY_DELAY * Math.pow(2, attempt);
}

/**
 * Uploads a file to storage
 * @param options - Upload options
 * @returns Upload result
 */
export async function uploadFile(options: UploadOptions): Promise<FileUploadResult> {
  const { file, bucket: bucketName, path, onProgress, metadata, upsert = false } = options;

  try {
    const bucketConfig = getBucketConfig(bucketName);

    // Validate file size
    if (file.size > bucketConfig.maxFileSize) {
      return {
        success: false,
        error: `Размер файла превышает максимально допустимый (${Math.round(bucketConfig.maxFileSize / 1024 / 1024)} МБ)`,
      };
    }

    // Validate MIME type
    if (!bucketConfig.allowedMimeTypes.includes(file.type)) {
      return {
        success: false,
        error: `Тип файла ${file.type} не разрешен для загрузки`,
      };
    }

    // Prepare upload options
    const uploadOptions: {
      cacheControl?: string;
      contentType?: string;
      upsert?: boolean;
    } = {
      cacheControl: '3600',
      contentType: file.type,
      upsert,
    };

    // Upload the file
    const { data, error } = await bucket(bucketName).upload(path, file, uploadOptions);

    if (error) {
      throw createStorageError(error, { bucketName, path, fileSize: file.size });
    }

    if (!data) {
      throw createStorageError(
        new Error('Загрузка завершилась без данных'),
        STORAGE_ERROR_CODES.UPLOAD_FAILED,
        undefined,
        { bucketName, path }
      );
    }

    // Get public URL for public buckets
    const publicUrl = bucketConfig.isPublic ? getPublicUrl(bucketName, path) : undefined;

    // Report 100% progress if callback is provided
    if (onProgress) {
      onProgress({
        loaded: file.size,
        total: file.size,
        percentage: 100,
      });
    }

    return {
      success: true,
      s3Key: data.path,
      publicUrl,
      fileSize: file.size,
      mimeType: file.type,
    };
  } catch (error) {
    const storageError = createStorageError(error, {
      bucketName,
      path,
      fileSize: file.size,
      fileName: file.name,
    });

    return {
      success: false,
      error: storageError.message,
    };
  }
}

/**
 * Uploads a file with retry logic
 * @param options - Upload options
 * @returns Upload result
 */
export async function uploadFileWithRetry(options: UploadOptions): Promise<FileUploadResult> {
  let lastError: FileUploadResult | undefined;

  for (let attempt = 0; attempt < UPLOAD_CONFIG.MAX_RETRIES; attempt++) {
    const result = await uploadFile(options);

    // If successful, return immediately
    if (result.success) {
      return result;
    }

    lastError = result;

    // If this is not the last attempt, wait before retrying
    if (attempt < UPLOAD_CONFIG.MAX_RETRIES - 1) {
      const delay = UPLOAD_CONFIG.USE_EXPONENTIAL_BACKOFF
        ? calculateBackoffDelay(attempt)
        : UPLOAD_CONFIG.RETRY_DELAY;

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  // All retries failed
  return {
    success: false,
    error: lastError?.error || 'Не удалось загрузить файл после нескольких попыток',
  };
}

/**
 * Uploads multiple files sequentially
 * @param files - Array of upload options for each file
 * @returns Array of upload results
 */
export async function uploadMultipleFiles(
  files: UploadOptions[]
): Promise<FileUploadResult[]> {
  const results: FileUploadResult[] = [];

  for (const fileOptions of files) {
    const result = await uploadFileWithRetry(fileOptions);
    results.push(result);

    // If a file fails and we want to stop on first error, break
    // For now, we continue uploading other files even if one fails
  }

  return results;
}

/**
 * Replaces an existing file with a new one
 * @param options - Upload options with upsert enabled
 * @returns Upload result
 */
export async function replaceFile(options: UploadOptions): Promise<FileUploadResult> {
  return uploadFileWithRetry({
    ...options,
    upsert: true,
  });
}
