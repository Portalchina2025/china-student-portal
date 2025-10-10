/**
 * File deletion hook
 *
 * This hook provides a convenient interface for deleting files
 * with error handling and rollback support.
 *
 * @example
 * ```typescript
 * const { deleteFile, isDeleting, error, reset } = useFileDelete();
 *
 * const handleDelete = async () => {
 *   const result = await deleteFile({
 *     bucket: 'documents',
 *     path: 'user-123/passport.pdf',
 *   });
 *
 *   if (result.success) {
 *     console.log('File deleted successfully');
 *   }
 * };
 * ```
 */

import { useState, useCallback } from 'react';
import type { DeleteOptions, FileDeleteResult } from '@/shared/types';
import { deleteFileWithRollback } from '@/shared/lib/storage';

interface UseFileDeleteReturn {
  /** Delete a file from storage */
  deleteFile: (options: DeleteOptions, onBeforeDelete?: () => Promise<void>) => Promise<FileDeleteResult>;
  /** Whether a file is currently being deleted */
  isDeleting: boolean;
  /** Error message if deletion failed */
  error: string | null;
  /** Reset the hook state */
  reset: () => void;
}

/**
 * Hook for deleting files from storage
 * @returns Delete utilities and state
 */
export function useFileDelete(): UseFileDeleteReturn {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deleteFile = useCallback(
    async (options: DeleteOptions, onBeforeDelete?: () => Promise<void>): Promise<FileDeleteResult> => {
      setIsDeleting(true);
      setError(null);

      try {
        const result = await deleteFileWithRollback(options, onBeforeDelete);

        if (!result.success) {
          setError(result.error || 'Не удалось удалить файл');
        }

        return result;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Неизвестная ошибка при удалении файла';
        setError(errorMessage);
        return {
          success: false,
          error: errorMessage,
        };
      } finally {
        setIsDeleting(false);
      }
    },
    []
  );

  const reset = useCallback(() => {
    setIsDeleting(false);
    setError(null);
  }, []);

  return {
    deleteFile,
    isDeleting,
    error,
    reset,
  };
}
