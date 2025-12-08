/**
 * File download utilities
 *
 * This module provides functions for downloading files from storage
 * and triggering browser downloads.
 */

import { bucket, getPublicUrl, getSignedUrl } from './client';
import { getBucketConfig } from './config';
import { createStorageError } from './errors';

import type { DownloadOptions, FileDownloadResult, StorageBucket } from '@/shared/types';

/**
 * Triggers a browser download for a Blob
 * @param blob - The blob to download
 * @param filename - The filename for the download
 */
function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Downloads a file from storage
 * @param options - Download options
 * @returns Download result with blob
 */
export async function downloadFile(options: DownloadOptions): Promise<FileDownloadResult> {
  const { bucket: bucketName, path, filename, triggerDownload = true } = options;

  try {
    const { data, error } = await bucket(bucketName).download(path);

    if (error) {
      throw createStorageError(error, { bucketName, path });
    }

    if (!data) {
      throw createStorageError(
        new Error('Файл не найден'),
        undefined,
        undefined,
        { bucketName, path }
      );
    }

    // Trigger browser download if requested
    if (triggerDownload) {
      const downloadFilename = filename || path.split('/').pop() || 'download';
      triggerBrowserDownload(data, downloadFilename);
    }

    return {
      success: true,
      blob: data,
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
 * Gets a download URL for a file (public URL or signed URL depending on bucket)
 * @param bucketName - The bucket name
 * @param path - The file path
 * @param expiresIn - Expiration time in seconds for signed URLs (default: 3600)
 * @returns The download URL
 */
export async function getDownloadUrl(
  bucketName: StorageBucket,
  path: string,
  expiresIn: number = 3600
): Promise<string> {
  const bucketConfig = getBucketConfig(bucketName);

  if (bucketConfig.isPublic) {
    // For public buckets, return the public URL
    return getPublicUrl(bucketName, path);
  } else {
    // For private buckets, create a signed URL
    return getSignedUrl(bucketName, path, expiresIn);
  }
}

/**
 * Downloads a file using a URL (for public buckets or signed URLs)
 * @param url - The URL to download from
 * @param filename - The filename for the download
 */
export async function downloadFileFromUrl(url: string, filename: string): Promise<void> {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Не удалось загрузить файл: ${response.statusText}`);
    }

    const blob = await response.blob();
    triggerBrowserDownload(blob, filename);
  } catch (error) {
    throw createStorageError(error, { url, filename });
  }
}

/**
 * Downloads multiple files as a zip (requires additional implementation)
 * @param files - Array of file options to download
 * @param zipFilename - Name for the zip file
 * @returns Download result
 */
export async function downloadMultipleFilesAsZip(
  files: DownloadOptions[],
  zipFilename: string = 'files.zip'
): Promise<FileDownloadResult> {
  // TODO: Implement zip functionality using a library like JSZip
  // For now, return an error
  return {
    success: false,
    error: 'Массовая загрузка файлов пока не реализована',
  };
}

/**
 * Opens a file in a new browser tab (useful for PDFs)
 * @param bucketName - The bucket name
 * @param path - The file path
 */
export async function openFileInNewTab(bucketName: StorageBucket, path: string): Promise<void> {
  try {
    const url = await getDownloadUrl(bucketName, path);
    window.open(url, '_blank');
  } catch (error) {
    throw createStorageError(error, { bucketName, path });
  }
}
