/**
 * File access validation utilities
 *
 * This module provides functions for checking user access to files
 * based on role and ownership.
 */

import { supabase } from '@/integrations/supabase/client';
import type { FileAccessResult } from '../model/types';

/**
 * Checks if a user is an admin
 * @param userId - The user ID to check
 * @returns True if the user is an admin
 */
async function isUserAdmin(userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (error || !data) {
      return false;
    }

    return data.role === 'admin';
  } catch (error) {
    console.error('Error checking admin status:', error);
    return false;
  }
}

/**
 * Validates if a user can access a document
 * @param documentId - The document ID
 * @param userId - The user ID requesting access
 * @returns Access result with reason if denied
 */
export async function validateDocumentAccess(
  documentId: string,
  userId: string
): Promise<FileAccessResult> {
  try {
    // Check if user is admin
    const isAdmin = await isUserAdmin(userId);

    if (isAdmin) {
      return { hasAccess: true };
    }

    // Check if user owns the document
    const { data, error } = await supabase
      .from('documents')
      .select('user_id')
      .eq('id', documentId)
      .single();

    if (error) {
      return {
        hasAccess: false,
        reason: 'Документ не найден',
      };
    }

    if (!data) {
      return {
        hasAccess: false,
        reason: 'Документ не найден',
      };
    }

    if (data.user_id !== userId) {
      return {
        hasAccess: false,
        reason: 'У вас нет доступа к этому документу',
      };
    }

    return { hasAccess: true };
  } catch (error) {
    console.error('Error validating document access:', error);
    return {
      hasAccess: false,
      reason: 'Ошибка при проверке доступа',
    };
  }
}

/**
 * Validates if a user can access a useful file
 * Useful files are accessible to all authenticated users if they are active
 * @param fileId - The useful file ID
 * @param userId - The user ID requesting access
 * @returns Access result with reason if denied
 */
export async function validateUsefulFileAccess(
  fileId: string,
  userId: string
): Promise<FileAccessResult> {
  try {
    // Check if user is admin
    const isAdmin = await isUserAdmin(userId);

    // Admins can access all files (including inactive ones)
    if (isAdmin) {
      return { hasAccess: true };
    }

    // Check if file is active
    const { data, error } = await supabase
      .from('useful_files')
      .select('is_active')
      .eq('id', fileId)
      .single();

    if (error) {
      return {
        hasAccess: false,
        reason: 'Файл не найден',
      };
    }

    if (!data) {
      return {
        hasAccess: false,
        reason: 'Файл не найден',
      };
    }

    if (!data.is_active) {
      return {
        hasAccess: false,
        reason: 'Файл недоступен',
      };
    }

    return { hasAccess: true };
  } catch (error) {
    console.error('Error validating useful file access:', error);
    return {
      hasAccess: false,
      reason: 'Ошибка при проверке доступа',
    };
  }
}

/**
 * Validates if a user can upload files
 * Only admins can upload files
 * @param userId - The user ID requesting upload access
 * @returns Access result with reason if denied
 */
export async function validateUploadAccess(userId: string): Promise<FileAccessResult> {
  try {
    const isAdmin = await isUserAdmin(userId);

    if (!isAdmin) {
      return {
        hasAccess: false,
        reason: 'Только администраторы могут загружать файлы',
      };
    }

    return { hasAccess: true };
  } catch (error) {
    console.error('Error validating upload access:', error);
    return {
      hasAccess: false,
      reason: 'Ошибка при проверке доступа',
    };
  }
}

/**
 * Validates if a user can delete a file
 * Only admins can delete files
 * @param userId - The user ID requesting delete access
 * @returns Access result with reason if denied
 */
export async function validateDeleteAccess(userId: string): Promise<FileAccessResult> {
  try {
    const isAdmin = await isUserAdmin(userId);

    if (!isAdmin) {
      return {
        hasAccess: false,
        reason: 'Только администраторы могут удалять файлы',
      };
    }

    return { hasAccess: true };
  } catch (error) {
    console.error('Error validating delete access:', error);
    return {
      hasAccess: false,
      reason: 'Ошибка при проверке доступа',
    };
  }
}

/**
 * Gets the current authenticated user ID
 * @returns User ID or null if not authenticated
 */
export async function getCurrentUserId(): Promise<string | null> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user?.id || null;
  } catch (error) {
    console.error('Error getting current user:', error);
    return null;
  }
}
