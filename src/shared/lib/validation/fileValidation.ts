/**
 * File validation utilities
 *
 * This module provides functions for validating files before upload,
 * including size, MIME type, and extension checks.
 */

import type { FileValidationResult } from '@/shared/types';
import { STORAGE_CONFIG } from '@/shared/config';

/**
 * Validates file size against a maximum limit
 * @param file - The file to validate
 * @param maxSize - Maximum allowed size in bytes
 * @returns True if the file size is valid
 */
export function validateFileSize(file: File, maxSize: number): boolean {
  return file.size <= maxSize;
}

/**
 * Validates file MIME type against allowed types
 * @param file - The file to validate
 * @param allowedTypes - Array of allowed MIME types
 * @returns True if the file MIME type is allowed
 */
export function validateFileMimeType(file: File, allowedTypes: string[]): boolean {
  return allowedTypes.includes(file.type);
}

/**
 * Validates file extension against allowed extensions
 * @param fileName - The file name to validate
 * @param allowedExtensions - Array of allowed extensions (e.g., ['.pdf', '.docx'])
 * @returns True if the file extension is allowed
 */
export function validateFileExtension(fileName: string, allowedExtensions: string[]): boolean {
  const extension = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
  return allowedExtensions.some((ext) => ext.toLowerCase() === extension);
}

/**
 * Options for file validation
 */
export interface FileValidationOptions {
  /** Maximum file size in bytes */
  maxSize?: number;
  /** Allowed MIME types */
  allowedMimeTypes?: string[];
  /** Allowed file extensions (e.g., ['.pdf', '.docx']) */
  allowedExtensions?: string[];
  /** Whether to validate MIME type (default: true) */
  validateMimeType?: boolean;
  /** Whether to validate file extension (default: false) */
  validateExtension?: boolean;
}

/**
 * Performs comprehensive file validation
 * @param file - The file to validate
 * @param options - Validation options
 * @returns Validation result with errors array
 */
export function validateFile(file: File, options: FileValidationOptions = {}): FileValidationResult {
  const {
    maxSize = STORAGE_CONFIG.FILE_SIZE_LIMITS.MAX_FILE_SIZE,
    allowedMimeTypes = STORAGE_CONFIG.ALLOWED_MIME_TYPES.all,
    allowedExtensions = [],
    validateMimeType: shouldValidateMimeType = true,
    validateExtension: shouldValidateExtension = false,
  } = options;

  const errors: string[] = [];

  // Validate file size
  if (!validateFileSize(file, maxSize)) {
    errors.push(`Размер файла превышает максимально допустимый (${formatFileSize(maxSize)})`);
  }

  // Validate MIME type
  if (shouldValidateMimeType && !validateFileMimeType(file, allowedMimeTypes)) {
    errors.push(`Тип файла ${file.type} не разрешен для загрузки`);
  }

  // Validate file extension
  if (shouldValidateExtension && allowedExtensions.length > 0) {
    if (!validateFileExtension(file.name, allowedExtensions)) {
      errors.push(
        `Расширение файла должно быть одним из: ${allowedExtensions.join(', ')}`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates an image file
 * @param file - The file to validate
 * @returns Validation result
 */
export function validateImageFile(file: File): FileValidationResult {
  return validateFile(file, {
    maxSize: STORAGE_CONFIG.FILE_SIZE_LIMITS.MAX_IMAGE_SIZE,
    allowedMimeTypes: STORAGE_CONFIG.ALLOWED_MIME_TYPES.images,
    validateMimeType: true,
  });
}

/**
 * Validates a document file
 * @param file - The file to validate
 * @returns Validation result
 */
export function validateDocumentFile(file: File): FileValidationResult {
  return validateFile(file, {
    maxSize: STORAGE_CONFIG.FILE_SIZE_LIMITS.MAX_DOCUMENT_SIZE,
    allowedMimeTypes: STORAGE_CONFIG.ALLOWED_MIME_TYPES.documents,
    validateMimeType: true,
  });
}

/**
 * Formats file size in human-readable format
 * @param bytes - File size in bytes
 * @returns Formatted string (e.g., "1.5 МБ", "500 КБ")
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Байт';

  const k = 1024;
  const sizes = ['Байт', 'КБ', 'МБ', 'ГБ'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  const value = bytes / Math.pow(k, i);
  const formattedValue = i === 0 ? value : value.toFixed(1);

  return `${formattedValue} ${sizes[i]}`;
}

/**
 * Gets file extension from filename
 * @param fileName - The file name
 * @returns File extension (e.g., ".pdf")
 */
export function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot === -1) return '';
  return fileName.substring(lastDot).toLowerCase();
}

/**
 * Checks if a file is an image based on MIME type
 * @param file - The file to check
 * @returns True if the file is an image
 */
export function isImageFile(file: File): boolean {
  return STORAGE_CONFIG.ALLOWED_MIME_TYPES.images.includes(file.type);
}

/**
 * Checks if a file is a document based on MIME type
 * @param file - The file to check
 * @returns True if the file is a document
 */
export function isDocumentFile(file: File): boolean {
  return STORAGE_CONFIG.ALLOWED_MIME_TYPES.documents.includes(file.type);
}

/**
 * Validates multiple files
 * @param files - Array of files to validate
 * @param options - Validation options
 * @returns Map of file names to validation results
 */
export function validateMultipleFiles(
  files: File[],
  options: FileValidationOptions = {}
): Map<string, FileValidationResult> {
  const results = new Map<string, FileValidationResult>();

  for (const file of files) {
    results.set(file.name, validateFile(file, options));
  }

  return results;
}

/**
 * Gets a human-readable error message for validation errors
 * @param validationResult - The validation result
 * @returns A single error message string
 */
export function getValidationErrorMessage(validationResult: FileValidationResult): string {
  if (validationResult.valid) {
    return '';
  }

  return validationResult.errors.join('. ');
}

/**
 * Transliterates Cyrillic characters to Latin
 * @param text - Text to transliterate
 * @returns Transliterated text
 */
function transliterate(text: string): string {
  const cyrillicToLatin: Record<string, string> = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e',
    'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
    'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
    'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch',
    'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
    'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'E',
    'Ж': 'Zh', 'З': 'Z', 'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M',
    'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U',
    'Ф': 'F', 'Х': 'H', 'Ц': 'Ts', 'Ч': 'Ch', 'Ш': 'Sh', 'Щ': 'Sch',
    'Ъ': '', 'Ы': 'Y', 'Ь': '', 'Э': 'E', 'Ю': 'Yu', 'Я': 'Ya',
  };

  return text
    .split('')
    .map(char => cyrillicToLatin[char] || char)
    .join('');
}

/**
 * Sanitizes a file name for safe storage
 * - Transliterates Cyrillic to Latin
 * - Replaces spaces with underscores
 * - Removes special characters except dots, dashes, and underscores
 * - Converts to lowercase
 * - Preserves file extension
 *
 * @param fileName - Original file name
 * @returns Sanitized file name safe for S3 storage
 *
 * @example
 * sanitizeFileName("Мой файл (копия).pdf") // => "moy_fayl_kopiya.pdf"
 * sanitizeFileName("25 фраз.pdf") // => "25_fraz.pdf"
 */
export function sanitizeFileName(fileName: string): string {
  // Split name and extension
  const lastDotIndex = fileName.lastIndexOf('.');
  const name = lastDotIndex > 0 ? fileName.substring(0, lastDotIndex) : fileName;
  const extension = lastDotIndex > 0 ? fileName.substring(lastDotIndex) : '';

  // Sanitize the name part
  const sanitized = transliterate(name)
    .toLowerCase()
    .replace(/\s+/g, '_')           // Replace spaces with underscores
    .replace(/[^\w\-_.]/g, '')      // Remove special characters except dash, underscore, dot
    .replace(/_+/g, '_')            // Replace multiple underscores with single
    .replace(/^_|_$/g, '');         // Remove leading/trailing underscores

  return sanitized + extension.toLowerCase();
}

/**
 * Generates a unique file name with timestamp and sanitized original name
 * @param originalName - Original file name
 * @param prefix - Optional prefix (e.g., category, folder)
 * @returns Unique sanitized file name
 *
 * @example
 * generateUniqueFileName("мой файл.pdf", "guides") // => "guides/1234567890_moy_fayl.pdf"
 * generateUniqueFileName("25 фраз.pdf") // => "1234567890_25_fraz.pdf"
 */
export function generateUniqueFileName(originalName: string, prefix?: string): string {
  const sanitized = sanitizeFileName(originalName);
  const timestamp = Date.now();
  const baseName = prefix ? `${prefix}/${timestamp}_${sanitized}` : `${timestamp}_${sanitized}`;

  return baseName;
}
