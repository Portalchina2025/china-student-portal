/**
 * Storage client wrapper
 *
 * This module provides a wrapper around the Supabase storage client
 * with additional utility functions for working with storage buckets.
 */

import { supabase } from '@/integrations/supabase/client';
import type { StorageBucket } from '@/shared/types';
import { createStorageError, STORAGE_ERROR_CODES } from './errors';

/**
 * Gets a reference to a storage bucket
 * @param bucketName - The name of the bucket
 * @returns A storage bucket reference
 */
export function bucket(bucketName: StorageBucket) {
  return supabase.storage.from(bucketName);
}

/**
 * Checks if a bucket exists
 * @param bucketName - The name of the bucket to check
 * @returns True if the bucket exists, false otherwise
 */
export async function bucketExists(bucketName: StorageBucket): Promise<boolean> {
  try {
    const { data, error } = await supabase.storage.listBuckets();

    if (error) {
      throw createStorageError(error, { bucketName });
    }

    return data.some((b) => b.name === bucketName);
  } catch (error) {
    // If we can't list buckets, assume the bucket exists to avoid blocking operations
    console.error('Error checking bucket existence:', error);
    return true;
  }
}

/**
 * Gets the public URL for a file in a public bucket
 * @param bucketName - The name of the bucket
 * @param path - The path to the file
 * @returns The public URL
 */
export function getPublicUrl(bucketName: StorageBucket, path: string): string {
  const { data } = bucket(bucketName).getPublicUrl(path);
  return data.publicUrl;
}

/**
 * Creates a signed URL for a file in a private bucket
 * @param bucketName - The name of the bucket
 * @param path - The path to the file
 * @param expiresIn - Expiration time in seconds (default: 3600 = 1 hour)
 * @returns The signed URL
 */
export async function getSignedUrl(
  bucketName: StorageBucket,
  path: string,
  expiresIn: number = 3600
): Promise<string> {
  try {
    const { data, error } = await bucket(bucketName).createSignedUrl(path, expiresIn);

    if (error) {
      throw createStorageError(error, { bucketName, path, expiresIn });
    }

    if (!data?.signedUrl) {
      throw createStorageError(
        new Error('Не удалось создать подписанную ссылку'),
        STORAGE_ERROR_CODES.UNKNOWN_ERROR,
        undefined,
        { bucketName, path }
      );
    }

    return data.signedUrl;
  } catch (error) {
    throw createStorageError(error, { bucketName, path, expiresIn });
  }
}

/**
 * Lists all files in a bucket at a given path
 * @param bucketName - The name of the bucket
 * @param path - The path to list files from (default: root)
 * @returns Array of file objects
 */
export async function listFiles(bucketName: StorageBucket, path: string = '') {
  try {
    const { data, error } = await bucket(bucketName).list(path);

    if (error) {
      throw createStorageError(error, { bucketName, path });
    }

    return data || [];
  } catch (error) {
    throw createStorageError(error, { bucketName, path });
  }
}

/**
 * Gets metadata for a file
 * @param bucketName - The name of the bucket
 * @param path - The path to the file
 * @returns File metadata
 */
export async function getFileMetadata(bucketName: StorageBucket, path: string) {
  try {
    const { data, error } = await bucket(bucketName).list(path.split('/').slice(0, -1).join('/'), {
      search: path.split('/').pop(),
    });

    if (error) {
      throw createStorageError(error, { bucketName, path });
    }

    if (!data || data.length === 0) {
      throw createStorageError(
        new Error('Файл не найден'),
        STORAGE_ERROR_CODES.FILE_NOT_FOUND,
        undefined,
        { bucketName, path }
      );
    }

    return data[0];
  } catch (error) {
    throw createStorageError(error, { bucketName, path });
  }
}

/**
 * The storage client singleton
 */
export const storageClient = {
  bucket,
  bucketExists,
  getPublicUrl,
  getSignedUrl,
  listFiles,
  getFileMetadata,
};
