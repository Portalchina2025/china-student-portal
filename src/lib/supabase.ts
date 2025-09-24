import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'YOUR_SUPABASE_URL'
const supabaseKey = 'YOUR_SUPABASE_ANON_KEY'

export const supabase = createClient(supabaseUrl, supabaseKey)

// Types for the database
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          email: string | null
          phone: string | null
          city: string | null
          birth_date: string | null
          role: 'student' | 'admin'
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          email?: string | null
          phone?: string | null
          city?: string | null
          birth_date?: string | null
          role?: 'student' | 'admin'
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          email?: string | null
          phone?: string | null
          city?: string | null
          birth_date?: string | null
          role?: 'student' | 'admin'
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      students: {
        Row: {
          id: string
          student_id: string | null
          progress: number
          status: string
          manager_comment: string | null
          manager_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          student_id?: string | null
          progress?: number
          status?: string
          manager_comment?: string | null
          manager_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          student_id?: string | null
          progress?: number
          status?: string
          manager_comment?: string | null
          manager_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      universities: {
        Row: {
          id: string
          name: string
          name_en: string | null
          city: string | null
          country: string
          description: string | null
          website: string | null
          logo_url: string | null
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          name_en?: string | null
          city?: string | null
          country?: string
          description?: string | null
          website?: string | null
          logo_url?: string | null
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          name_en?: string | null
          city?: string | null
          country?: string
          description?: string | null
          website?: string | null
          logo_url?: string | null
          is_active?: boolean
          created_at?: string
        }
      }
      applications: {
        Row: {
          id: string
          student_id: string
          university_id: string | null
          program_id: string | null
          status: 'pending' | 'review' | 'approved' | 'rejected'
          priority: 'low' | 'medium' | 'high'
          progress: number
          submitted_at: string
          deadline: string | null
          manager_comment: string | null
          student_comment: string | null
          documents: any
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          student_id: string
          university_id?: string | null
          program_id?: string | null
          status?: 'pending' | 'review' | 'approved' | 'rejected'
          priority?: 'low' | 'medium' | 'high'
          progress?: number
          submitted_at?: string
          deadline?: string | null
          manager_comment?: string | null
          student_comment?: string | null
          documents?: any
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          student_id?: string
          university_id?: string | null
          program_id?: string | null
          status?: 'pending' | 'review' | 'approved' | 'rejected'
          priority?: 'low' | 'medium' | 'high'
          progress?: number
          submitted_at?: string
          deadline?: string | null
          manager_comment?: string | null
          student_comment?: string | null
          documents?: any
          created_at?: string
          updated_at?: string
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          title: string
          message: string | null
          type: 'info' | 'success' | 'warning' | 'error'
          is_read: boolean
          action_url: string | null
          created_at: string
          read_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          message?: string | null
          type?: 'info' | 'success' | 'warning' | 'error'
          is_read?: boolean
          action_url?: string | null
          created_at?: string
          read_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          message?: string | null
          type?: 'info' | 'success' | 'warning' | 'error'
          is_read?: boolean
          action_url?: string | null
          created_at?: string
          read_at?: string | null
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      user_role: 'student' | 'admin'
      application_status: 'pending' | 'review' | 'approved' | 'rejected'
      application_priority: 'low' | 'medium' | 'high'
      notification_type: 'info' | 'success' | 'warning' | 'error'
    }
  }
}