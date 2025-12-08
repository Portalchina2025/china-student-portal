/**
 * Error handling utilities
 *
 * Provides type-safe error handling for try-catch blocks
 */

/**
 * Type guard for Error instances
 */
export function isError(value: unknown): value is Error {
  return value instanceof Error;
}

/**
 * Extracts error message from unknown error type
 * Use this in catch blocks instead of `error: any`
 *
 * @example
 * ```typescript
 * try {
 *   // ...
 * } catch (error) {
 *   toast({ title: "Ошибка", description: getErrorMessage(error) });
 * }
 * ```
 */
export function getErrorMessage(error: unknown): string {
  if (isError(error)) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message;
  }

  return 'Произошла неизвестная ошибка';
}

/**
 * Type for Supabase errors
 */
export interface SupabaseError {
  message: string;
  code?: string;
  details?: string;
  hint?: string;
}

/**
 * Type guard for Supabase error response
 */
export function isSupabaseError(value: unknown): value is SupabaseError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof (value as { message: unknown }).message === 'string'
  );
}

