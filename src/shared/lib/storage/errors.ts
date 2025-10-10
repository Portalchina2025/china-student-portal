/**
 * Storage error handling utilities
 *
 * This module provides custom error classes and utilities for handling
 * storage-related errors with proper error codes and messages.
 */

/**
 * Storage error codes
 */
export const STORAGE_ERROR_CODES = {
  /** File not found in storage */
  FILE_NOT_FOUND: 'FILE_NOT_FOUND',
  /** User does not have permission to access the file */
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  /** File size exceeds the maximum allowed size */
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  /** File type is not allowed */
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  /** Network error during upload/download */
  NETWORK_ERROR: 'NETWORK_ERROR',
  /** Storage bucket not found */
  BUCKET_NOT_FOUND: 'BUCKET_NOT_FOUND',
  /** Upload failed */
  UPLOAD_FAILED: 'UPLOAD_FAILED',
  /** Download failed */
  DOWNLOAD_FAILED: 'DOWNLOAD_FAILED',
  /** Delete failed */
  DELETE_FAILED: 'DELETE_FAILED',
  /** Unknown error */
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const;

export type StorageErrorCode = typeof STORAGE_ERROR_CODES[keyof typeof STORAGE_ERROR_CODES];

/**
 * Custom error class for storage operations
 */
export class StorageError extends Error {
  /** Error code for programmatic handling */
  public readonly code: StorageErrorCode;
  /** Original error that caused this error */
  public readonly originalError?: unknown;
  /** Additional context about the error */
  public readonly context?: Record<string, unknown>;

  constructor(
    message: string,
    code: StorageErrorCode = STORAGE_ERROR_CODES.UNKNOWN_ERROR,
    originalError?: unknown,
    context?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
    this.originalError = originalError;
    this.context = context;

    // Maintains proper stack trace for where our error was thrown
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, StorageError);
    }
  }
}

/**
 * Type guard to check if an error is a StorageError
 * @param error - The error to check
 * @returns True if the error is a StorageError
 */
export function isStorageError(error: unknown): error is StorageError {
  return error instanceof StorageError;
}

/**
 * Creates a StorageError from a Supabase storage error
 * @param error - The original Supabase error
 * @param context - Additional context about the operation
 * @returns A StorageError instance
 */
export function createStorageError(
  error: unknown,
  context?: Record<string, unknown>
): StorageError {
  // If it's already a StorageError, return it
  if (isStorageError(error)) {
    return error;
  }

  // Handle Supabase storage errors
  if (error && typeof error === 'object' && 'message' in error) {
    const errorMessage = String(error.message || 'Unknown storage error');
    const errorCode = 'error' in error ? String(error.error) : undefined;

    // Map Supabase error codes to our error codes
    let code: StorageErrorCode = STORAGE_ERROR_CODES.UNKNOWN_ERROR;
    let message = errorMessage;

    if (errorMessage.includes('not found') || errorCode === '404') {
      code = STORAGE_ERROR_CODES.FILE_NOT_FOUND;
      message = 'Файл не найден в хранилище';
    } else if (errorMessage.includes('permission') || errorMessage.includes('authorized') || errorCode === '403') {
      code = STORAGE_ERROR_CODES.PERMISSION_DENIED;
      message = 'Недостаточно прав для доступа к файлу';
    } else if (errorMessage.includes('size') || errorMessage.includes('large')) {
      code = STORAGE_ERROR_CODES.FILE_TOO_LARGE;
      message = 'Размер файла превышает допустимый лимит';
    } else if (errorMessage.includes('bucket')) {
      code = STORAGE_ERROR_CODES.BUCKET_NOT_FOUND;
      message = 'Хранилище не найдено';
    } else if (errorMessage.includes('network') || errorMessage.includes('timeout')) {
      code = STORAGE_ERROR_CODES.NETWORK_ERROR;
      message = 'Ошибка сети. Проверьте подключение к интернету';
    }

    return new StorageError(message, code, error, context);
  }

  // Handle generic errors
  const errorMessage = error instanceof Error ? error.message : String(error);
  return new StorageError(
    errorMessage || 'Неизвестная ошибка при работе с хранилищем',
    STORAGE_ERROR_CODES.UNKNOWN_ERROR,
    error,
    context
  );
}

/**
 * Gets a user-friendly error message from a storage error
 * @param error - The error to get the message from
 * @returns A user-friendly error message in Russian
 */
export function getErrorMessage(error: unknown): string {
  if (isStorageError(error)) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Произошла неизвестная ошибка при работе с файлами';
}
