/**
 * File download hook
 *
 * This hook provides a convenient interface for downloading files
 * with error handling and automatic browser download triggering.
 *
 * @example
 * ```typescript
 * const { download, isDownloading, error, reset } = useFileDownload();
 *
 * const handleDownload = async () => {
 *   const result = await download({
 *     bucket: 'documents',
 *     path: 'user-123/passport.pdf',
 *     filename: 'my-passport.pdf',
 *   });
 *
 *   if (result.success) {
 *     console.log('File downloaded successfully');
 *   }
 * };
 * ```
 */

import { useState, useCallback } from 'react';
import type { DownloadOptions, FileDownloadResult } from '@/shared/types';
import { downloadFile } from '@/shared/lib/storage';

interface UseFileDownloadReturn {
  /** Download a file from storage */
  download: (options: DownloadOptions) => Promise<FileDownloadResult>;
  /** Whether a file is currently being downloaded */
  isDownloading: boolean;
  /** Error message if download failed */
  error: string | null;
  /** Reset the hook state */
  reset: () => void;
}

/**
 * Hook for downloading files from storage
 * @returns Download utilities and state
 */
export function useFileDownload(): UseFileDownloadReturn {
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = useCallback(async (options: DownloadOptions): Promise<FileDownloadResult> => {
    setIsDownloading(true);
    setError(null);

    try {
      const result = await downloadFile(options);

      if (!result.success) {
        setError(result.error || 'Не удалось скачать файл');
      }

      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Неизвестная ошибка при скачивании файла';
      setError(errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    } finally {
      setIsDownloading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setIsDownloading(false);
    setError(null);
  }, []);

  return {
    download,
    isDownloading,
    error,
    reset,
  };
}
