/**
 * File upload hook
 *
 * This hook provides a convenient interface for uploading files with
 * progress tracking and error handling.
 *
 * @example
 * ```typescript
 * const { upload, isUploading, progress, error, reset } = useFileUpload();
 *
 * const handleUpload = async (file: File) => {
 *   const result = await upload({
 *     file,
 *     bucket: 'documents',
 *     path: `user-123/${file.name}`,
 *   });
 *
 *   if (result.success) {
 *     console.log('Uploaded to:', result.s3Key);
 *   }
 * };
 * ```
 */

import { useState, useCallback } from 'react';
import type { UploadOptions, FileUploadResult, UploadProgress } from '@/shared/types';
import { uploadFileWithRetry } from '@/shared/lib/storage';

interface UseFileUploadReturn {
  /** Upload a file to storage */
  upload: (options: UploadOptions) => Promise<FileUploadResult>;
  /** Whether a file is currently being uploaded */
  isUploading: boolean;
  /** Current upload progress (if available) */
  progress: UploadProgress | null;
  /** Error message if upload failed */
  error: string | null;
  /** Reset the hook state */
  reset: () => void;
}

/**
 * Hook for uploading files to storage
 * @returns Upload utilities and state
 */
export function useFileUpload(): UseFileUploadReturn {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(async (options: UploadOptions): Promise<FileUploadResult> => {
    setIsUploading(true);
    setError(null);
    setProgress({
      loaded: 0,
      total: options.file.size,
      percentage: 0,
    });

    try {
      // Wrap the onProgress callback to update our state
      const onProgress = (progressData: UploadProgress) => {
        setProgress(progressData);
        options.onProgress?.(progressData);
      };

      const result = await uploadFileWithRetry({
        ...options,
        onProgress,
      });

      if (!result.success) {
        setError(result.error || 'Не удалось загрузить файл');
      } else {
        // Set progress to 100% on success
        setProgress({
          loaded: options.file.size,
          total: options.file.size,
          percentage: 100,
        });
      }

      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Неизвестная ошибка при загрузке файла';
      setError(errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    } finally {
      setIsUploading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setIsUploading(false);
    setProgress(null);
    setError(null);
  }, []);

  return {
    upload,
    isUploading,
    progress,
    error,
    reset,
  };
}
