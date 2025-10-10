/**
 * Shared file types for the application
 *
 * This module contains all common types related to file operations,
 * including upload/download options, progress tracking, and storage buckets.
 */

/**
 * Available storage buckets in S3
 * - documents: Private bucket for student documents (passports, certificates, photos)
 * - useful-files: Public bucket for shared files accessible to all students
 */
export type StorageBucket = 'documents' | 'useful-files';

/**
 * File upload progress tracking
 */
export interface UploadProgress {
  /** Number of bytes uploaded so far */
  loaded: number;
  /** Total number of bytes to upload */
  total: number;
  /** Upload progress as percentage (0-100) */
  percentage: number;
  /** Current upload speed in bytes per second */
  speed?: number;
  /** Estimated time remaining in seconds */
  estimatedTimeRemaining?: number;
}

/**
 * Options for uploading a file to storage
 */
export interface UploadOptions {
  /** The file to upload */
  file: File;
  /** Target storage bucket */
  bucket: StorageBucket;
  /** Path within the bucket (e.g., 'user-id/filename.pdf') */
  path: string;
  /** Optional callback for progress updates */
  onProgress?: (progress: UploadProgress) => void;
  /** Optional metadata to store with the file */
  metadata?: Record<string, string>;
  /** Whether to overwrite existing file (default: false) */
  upsert?: boolean;
}

/**
 * Options for downloading a file from storage
 */
export interface DownloadOptions {
  /** Storage bucket to download from */
  bucket: StorageBucket;
  /** Path to the file within the bucket */
  path: string;
  /** Optional filename for the downloaded file (defaults to original filename) */
  filename?: string;
  /** Whether to trigger browser download (default: true) */
  triggerDownload?: boolean;
}

/**
 * Options for deleting a file from storage
 */
export interface DeleteOptions {
  /** Storage bucket to delete from */
  bucket: StorageBucket;
  /** Path to the file within the bucket */
  path: string;
  /** Optional database record ID for rollback if DB operation fails */
  dbRecordId?: string;
}

/**
 * Result of a file upload operation
 */
export interface FileUploadResult {
  /** Whether the upload was successful */
  success: boolean;
  /** S3 key (path) of the uploaded file */
  s3Key?: string;
  /** Public URL of the uploaded file (for public buckets) */
  publicUrl?: string;
  /** Size of the uploaded file in bytes */
  fileSize?: number;
  /** MIME type of the uploaded file */
  mimeType?: string;
  /** Error message if upload failed */
  error?: string;
}

/**
 * Result of a file download operation
 */
export interface FileDownloadResult {
  /** Whether the download was successful */
  success: boolean;
  /** Downloaded file as Blob */
  blob?: Blob;
  /** Error message if download failed */
  error?: string;
}

/**
 * Result of a file deletion operation
 */
export interface FileDeleteResult {
  /** Whether the deletion was successful */
  success: boolean;
  /** Error message if deletion failed */
  error?: string;
}

/**
 * File validation result
 */
export interface FileValidationResult {
  /** Whether the file is valid */
  valid: boolean;
  /** Array of error messages if validation failed */
  errors: string[];
}

/**
 * Allowed MIME types for different file categories
 */
export type AllowedMimeTypes = {
  documents: string[];
  images: string[];
  all: string[];
};
