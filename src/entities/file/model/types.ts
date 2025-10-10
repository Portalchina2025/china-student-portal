/**
 * File entity types
 *
 * This module contains types specific to the file entity,
 * representing file metadata stored in the database.
 */

import type { FileUploadResult, FileValidationResult } from '@/shared/types';

/**
 * File category enum
 */
export enum FileCategory {
  PASSPORT = 'passport',
  CERTIFICATE = 'certificate',
  PHOTO = 'photo',
  MEDICAL = 'medical',
  MOTIVATION_LETTER = 'motivation_letter',
  RECOMMENDATION = 'recommendation',
  LANGUAGE_CERT = 'language_cert',
  VISA_CHECKLIST = 'visa_checklist',
  CURRENCY_GUIDE = 'currency_guide',
  USEFUL_FILE = 'useful_file',
  OTHER = 'other',
}

/**
 * Base file metadata interface
 * This represents the common fields for all file types in the database
 */
export interface FileMetadata {
  /** Unique identifier */
  id: string;
  /** Name/title of the file */
  name: string;
  /** Description of the file */
  description?: string;
  /** S3 key (path in storage) */
  s3_key: string;
  /** S3 bucket name */
  s3_bucket: string;
  /** File size in bytes */
  file_size: number;
  /** MIME type */
  mime_type: string;
  /** File category */
  category?: FileCategory;
  /** Owner user ID (for documents) */
  user_id?: string;
  /** Admin who uploaded the file */
  uploaded_by?: string;
  /** Upload timestamp */
  uploaded_at: string;
  /** Last update timestamp */
  updated_at?: string;
  /** Whether the file is active (soft delete) */
  is_active?: boolean;
  /** Number of downloads (for useful files) */
  downloads?: number;
  /** Whether the file is marked as important */
  is_important?: boolean;
}

/**
 * Document file metadata (from documents table)
 */
export interface DocumentMetadata extends FileMetadata {
  /** Document type */
  document_type: string;
  /** Student user ID */
  user_id: string;
}

/**
 * Useful file metadata (from useful_files table)
 */
export interface UsefulFileMetadata extends FileMetadata {
  /** File category */
  category: string;
  /** Number of downloads */
  downloads: number;
  /** Whether the file is important */
  is_important: boolean;
  /** Whether the file is active */
  is_active: boolean;
}

/**
 * Upload result with database metadata
 */
export interface FileUploadWithMetadata extends FileUploadResult {
  /** Database record ID if created */
  recordId?: string;
  /** Full file metadata */
  metadata?: FileMetadata;
}

/**
 * File access check result
 */
export interface FileAccessResult {
  /** Whether the user has access to the file */
  hasAccess: boolean;
  /** Reason for denial if access is denied */
  reason?: string;
}

/**
 * File download info with metadata
 */
export interface FileDownloadInfo {
  /** File metadata */
  metadata: FileMetadata;
  /** Download URL (public or signed) */
  downloadUrl: string;
  /** URL expiration time (for signed URLs) */
  expiresAt?: Date;
}

/**
 * File query options
 */
export interface FileQueryOptions {
  /** Filter by user ID */
  userId?: string;
  /** Filter by category */
  category?: FileCategory | string;
  /** Filter by active status */
  isActive?: boolean;
  /** Search query (name/description) */
  search?: string;
  /** Sort by field */
  sortBy?: 'name' | 'uploaded_at' | 'file_size' | 'downloads';
  /** Sort order */
  sortOrder?: 'asc' | 'desc';
  /** Limit number of results */
  limit?: number;
  /** Offset for pagination */
  offset?: number;
}

/**
 * File statistics
 */
export interface FileStatistics {
  /** Total number of files */
  totalFiles: number;
  /** Total size in bytes */
  totalSize: number;
  /** Number of files by category */
  byCategory: Record<string, number>;
  /** Most downloaded files */
  topDownloads: FileMetadata[];
}
