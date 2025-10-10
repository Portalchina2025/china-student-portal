/**
 * Storage configuration and constants
 *
 * This module contains all configuration settings for file storage,
 * including size limits, allowed MIME types, and bucket configurations.
 */

import type { AllowedMimeTypes, StorageBucket } from '../types/files';

/**
 * Maximum file sizes in bytes
 */
export const FILE_SIZE_LIMITS = {
  /** Maximum size for general files (10MB) */
  MAX_FILE_SIZE: 10 * 1024 * 1024,
  /** Maximum size for images (5MB) */
  MAX_IMAGE_SIZE: 5 * 1024 * 1024,
  /** Maximum size for documents (20MB) */
  MAX_DOCUMENT_SIZE: 20 * 1024 * 1024,
} as const;

/**
 * Allowed MIME types for file uploads
 */
export const ALLOWED_MIME_TYPES: AllowedMimeTypes = {
  documents: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
    'text/plain',
  ],
  images: [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
  ],
  all: [], // Will be populated below
};

// Populate 'all' with all allowed types
ALLOWED_MIME_TYPES.all = [
  ...ALLOWED_MIME_TYPES.documents,
  ...ALLOWED_MIME_TYPES.images,
];

/**
 * File upload configuration
 */
export const UPLOAD_CONFIG = {
  /** Size of chunks for chunked uploads (1MB) */
  CHUNK_SIZE: 1024 * 1024,
  /** Maximum number of retry attempts for failed uploads */
  MAX_RETRIES: 3,
  /** Initial retry delay in milliseconds */
  RETRY_DELAY: 1000,
  /** Whether to use exponential backoff for retries */
  USE_EXPONENTIAL_BACKOFF: true,
} as const;

/**
 * Storage bucket configuration
 */
export interface BucketConfig {
  /** Bucket name in Supabase Storage */
  name: StorageBucket;
  /** Whether the bucket is publicly accessible */
  isPublic: boolean;
  /** Maximum file size for this bucket */
  maxFileSize: number;
  /** Allowed MIME types for this bucket */
  allowedMimeTypes: string[];
  /** Path prefix for files in this bucket */
  pathPrefix?: string;
}

/**
 * Configuration for all storage buckets
 */
export const BUCKETS: Record<StorageBucket, BucketConfig> = {
  documents: {
    name: 'documents',
    isPublic: false,
    maxFileSize: FILE_SIZE_LIMITS.MAX_DOCUMENT_SIZE,
    allowedMimeTypes: [...ALLOWED_MIME_TYPES.documents, ...ALLOWED_MIME_TYPES.images],
    pathPrefix: undefined, // Will be set dynamically based on user_id
  },
  'useful-files': {
    name: 'useful-files',
    isPublic: true,
    maxFileSize: FILE_SIZE_LIMITS.MAX_DOCUMENT_SIZE,
    allowedMimeTypes: ALLOWED_MIME_TYPES.documents,
    pathPrefix: undefined, // Will be set dynamically based on category
  },
} as const;

/**
 * Complete storage configuration
 */
export const STORAGE_CONFIG = {
  /** File size limits */
  FILE_SIZE_LIMITS,
  /** Allowed MIME types */
  ALLOWED_MIME_TYPES,
  /** Upload configuration */
  UPLOAD_CONFIG,
  /** Bucket configurations */
  BUCKETS,
} as const;

/**
 * Helper function to get bucket configuration
 * @param bucket - The bucket name
 * @returns The bucket configuration
 */
export function getBucketConfig(bucket: StorageBucket): BucketConfig {
  return BUCKETS[bucket];
}

/**
 * Helper function to check if a MIME type is allowed for a bucket
 * @param bucket - The bucket name
 * @param mimeType - The MIME type to check
 * @returns True if the MIME type is allowed
 */
export function isMimeTypeAllowed(bucket: StorageBucket, mimeType: string): boolean {
  const config = getBucketConfig(bucket);
  return config.allowedMimeTypes.includes(mimeType);
}

/**
 * Helper function to get maximum file size for a bucket
 * @param bucket - The bucket name
 * @returns Maximum file size in bytes
 */
export function getMaxFileSize(bucket: StorageBucket): number {
  return getBucketConfig(bucket).maxFileSize;
}
