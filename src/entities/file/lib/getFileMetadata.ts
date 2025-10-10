/**
 * Get file metadata utilities
 *
 * This module provides functions for retrieving file metadata from the database.
 */

import { supabase } from '@/integrations/supabase/client';
import type { FileMetadata, DocumentMetadata, UsefulFileMetadata } from '../model/types';

/**
 * Gets document metadata by ID
 * @param documentId - The document ID
 * @returns Document metadata or null if not found
 */
export async function getDocumentMetadata(documentId: string): Promise<DocumentMetadata | null> {
  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .single();

    if (error) {
      console.error('Error fetching document metadata:', error);
      return null;
    }

    if (!data) {
      return null;
    }

    return {
      id: data.id,
      name: data.name,
      document_type: data.document_type,
      s3_key: data.s3_key,
      s3_bucket: data.s3_bucket,
      file_size: data.file_size || 0,
      mime_type: data.mime_type || '',
      user_id: data.user_id,
      uploaded_by: data.uploaded_by,
      uploaded_at: data.uploaded_at,
      updated_at: data.updated_at,
    };
  } catch (error) {
    console.error('Error in getDocumentMetadata:', error);
    return null;
  }
}

/**
 * Gets useful file metadata by ID
 * @param fileId - The useful file ID
 * @returns Useful file metadata or null if not found
 */
export async function getUsefulFileMetadata(fileId: string): Promise<UsefulFileMetadata | null> {
  try {
    const { data, error } = await supabase
      .from('useful_files')
      .select('*')
      .eq('id', fileId)
      .single();

    if (error) {
      console.error('Error fetching useful file metadata:', error);
      return null;
    }

    if (!data) {
      return null;
    }

    return {
      id: data.id,
      name: data.name,
      description: data.description,
      category: data.category || '',
      s3_key: data.s3_key,
      s3_bucket: data.s3_bucket,
      file_size: data.file_size || 0,
      mime_type: data.mime_type || data.file_type || '',
      uploaded_by: data.uploaded_by,
      uploaded_at: data.created_at,
      updated_at: data.updated_at,
      is_active: data.is_active ?? true,
      downloads: data.downloads || 0,
      is_important: data.is_important || false,
    };
  } catch (error) {
    console.error('Error in getUsefulFileMetadata:', error);
    return null;
  }
}

/**
 * Gets file metadata by ID (automatically detects type)
 * @param fileId - The file ID
 * @param type - The file type ('document' or 'useful-file')
 * @returns File metadata or null if not found
 */
export async function getFileMetadata(
  fileId: string,
  type: 'document' | 'useful-file'
): Promise<FileMetadata | null> {
  if (type === 'document') {
    return getDocumentMetadata(fileId);
  } else {
    return getUsefulFileMetadata(fileId);
  }
}

/**
 * Gets all documents for a user
 * @param userId - The user ID
 * @returns Array of document metadata
 */
export async function getUserDocuments(userId: string): Promise<DocumentMetadata[]> {
  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('user_id', userId)
      .order('uploaded_at', { ascending: false });

    if (error) {
      console.error('Error fetching user documents:', error);
      return [];
    }

    if (!data) {
      return [];
    }

    return data.map((doc) => ({
      id: doc.id,
      name: doc.name,
      document_type: doc.document_type,
      s3_key: doc.s3_key,
      s3_bucket: doc.s3_bucket,
      file_size: doc.file_size || 0,
      mime_type: doc.mime_type || '',
      user_id: doc.user_id,
      uploaded_by: doc.uploaded_by,
      uploaded_at: doc.uploaded_at,
      updated_at: doc.updated_at,
    }));
  } catch (error) {
    console.error('Error in getUserDocuments:', error);
    return [];
  }
}

/**
 * Gets all active useful files
 * @param category - Optional category filter
 * @returns Array of useful file metadata
 */
export async function getActiveUsefulFiles(category?: string): Promise<UsefulFileMetadata[]> {
  try {
    let query = supabase
      .from('useful_files')
      .select('*')
      .eq('is_active', true)
      .order('is_important', { ascending: false })
      .order('created_at', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching useful files:', error);
      return [];
    }

    if (!data) {
      return [];
    }

    return data.map((file) => ({
      id: file.id,
      name: file.name,
      description: file.description,
      category: file.category || '',
      s3_key: file.s3_key,
      s3_bucket: file.s3_bucket,
      file_size: file.file_size || 0,
      mime_type: file.mime_type || file.file_type || '',
      uploaded_by: file.uploaded_by,
      uploaded_at: file.created_at,
      updated_at: file.updated_at,
      is_active: file.is_active ?? true,
      downloads: file.downloads || 0,
      is_important: file.is_important || false,
    }));
  } catch (error) {
    console.error('Error in getActiveUsefulFiles:', error);
    return [];
  }
}
