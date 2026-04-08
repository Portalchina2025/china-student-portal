export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {

  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      application_documents: {
        Row: {
          application_id: string
          created_at: string | null
          document_id: string
          id: string
          is_required: boolean | null
        }
        Insert: {
          application_id: string
          created_at?: string | null
          document_id: string
          id?: string
          is_required?: boolean | null
        }
        Update: {
          application_id?: string
          created_at?: string | null
          document_id?: string
          id?: string
          is_required?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "application_documents_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_documents_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          created_at: string | null
          deadline: string | null
          id: string
          manager_comment: string | null
          program: string
          progress: number | null
          status: Database["public"]["Enums"]["application_status"] | null
          student_id: string
          submitted_at: string | null
          university_expenses: string | null
          university_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          deadline?: string | null
          id?: string
          manager_comment?: string | null
          program: string
          progress?: number | null
          status?: Database["public"]["Enums"]["application_status"] | null
          student_id: string
          submitted_at?: string | null
          university_expenses?: string | null
          university_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deadline?: string | null
          id?: string
          manager_comment?: string | null
          program?: string
          progress?: number | null
          status?: Database["public"]["Enums"]["application_status"] | null
          student_id?: string
          submitted_at?: string | null
          university_expenses?: string | null
          university_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      currency_exchange_info: {
        Row: {
          content: string
          guide_s3_bucket: string | null
          guide_s3_key: string | null
          id: string
          telegram_contact: string | null
          updated_at: string | null
        }
        Insert: {
          content: string
          guide_s3_bucket?: string | null
          guide_s3_key?: string | null
          id?: string
          telegram_contact?: string | null
          updated_at?: string | null
        }
        Update: {
          content?: string
          guide_s3_bucket?: string | null
          guide_s3_key?: string | null
          id?: string
          telegram_contact?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      documents: {
        Row: {
          document_type: Database["public"]["Enums"]["document_type"]
          file_size: number | null
          id: string
          mime_type: string | null
          name: string
          s3_bucket: string
          s3_key: string
          uploaded_at: string | null
          uploaded_by: string | null
          user_id: string | null
        }
        Insert: {
          document_type: Database["public"]["Enums"]["document_type"]
          file_size?: number | null
          id?: string
          mime_type?: string | null
          name: string
          s3_bucket: string
          s3_key: string
          uploaded_at?: string | null
          uploaded_by?: string | null
          user_id?: string | null
        }
        Update: {
          document_type?: Database["public"]["Enums"]["document_type"]
          file_size?: number | null
          id?: string
          mime_type?: string | null
          name?: string
          s3_bucket?: string
          s3_key?: string
          uploaded_at?: string | null
          uploaded_by?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dormitory_requests: {
        Row: {
          comment: string | null
          created_at: string | null
          enabled_for_student: boolean | null
          id: string
          room_type: string | null
          status: string | null
          student_id: string
          university_id: string | null
          updated_at: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string | null
          enabled_for_student?: boolean | null
          id?: string
          room_type?: string | null
          status?: string | null
          student_id: string
          university_id?: string | null
          updated_at?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          enabled_for_student?: boolean | null
          id?: string
          room_type?: string | null
          status?: string | null
          student_id?: string
          university_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dormitory_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dormitory_requests_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string | null
          entity_id: string | null
          entity_type: Database["public"]["Enums"]["notification_entity_type"] | null
          id: string
          link: string | null
          message: string
          read: boolean | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          entity_id?: string | null
          entity_type?: Database["public"]["Enums"]["notification_entity_type"] | null
          id?: string
          link?: string | null
          message: string
          read?: boolean | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          entity_id?: string | null
          entity_type?: Database["public"]["Enums"]["notification_entity_type"] | null
          id?: string
          link?: string | null
          message?: string
          read?: boolean | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      partnership_requests: {
        Row: {
          city: string | null
          comment: string | null
          created_at: string | null
          email: string
          full_name: string
          id: string
          instagram: string | null
          other_social: string | null
          phone: string
          status: string | null
          telegram: string | null
          tiktok: string | null
          updated_at: string | null
        }
        Insert: {
          city?: string | null
          comment?: string | null
          created_at?: string | null
          email: string
          full_name: string
          id?: string
          instagram?: string | null
          other_social?: string | null
          phone: string
          status?: string | null
          telegram?: string | null
          tiktok?: string | null
          updated_at?: string | null
        }
        Update: {
          city?: string | null
          comment?: string | null
          created_at?: string | null
          email?: string
          full_name?: string
          id?: string
          instagram?: string | null
          other_social?: string | null
          phone?: string
          status?: string | null
          telegram?: string | null
          tiktok?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          birth_date: string | null
          city: string | null
          comment: string | null
          country: string | null
          created_at: string | null
          dormitory_enabled: boolean | null
          email: string
          first_name: string
          id: string
          last_name: string
          middle_name: string | null
          phone: string | null
          progress: number | null
          responsible_admin_id: string | null
          role: Database["public"]["Enums"]["user_role"] | null
          transfer_enabled: boolean | null
          updated_at: string | null
        }
        Insert: {
          birth_date?: string | null
          city?: string | null
          comment?: string | null
          country?: string | null
          created_at?: string | null
          dormitory_enabled?: boolean | null
          email: string
          first_name: string
          id: string
          last_name: string
          middle_name?: string | null
          phone?: string | null
          progress?: number | null
          responsible_admin_id?: string | null
          role?: Database["public"]["Enums"]["user_role"] | null
          transfer_enabled?: boolean | null
          updated_at?: string | null
        }
        Update: {
          birth_date?: string | null
          city?: string | null
          comment?: string | null
          country?: string | null
          created_at?: string | null
          dormitory_enabled?: boolean | null
          email?: string
          first_name?: string
          id?: string
          last_name?: string
          middle_name?: string | null
          phone?: string | null
          progress?: number | null
          responsible_admin_id?: string | null
          role?: Database["public"]["Enums"]["user_role"] | null
          transfer_enabled?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_responsible_admin_id_fkey"
            columns: ["responsible_admin_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transfer_requests: {
        Row: {
          comment: string | null
          created_at: string | null
          enabled_for_student: boolean | null
          from_location: string | null
          id: string
          passengers: number | null
          preferred_date: string | null
          status: string | null
          student_id: string
          to_location: string | null
          updated_at: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string | null
          enabled_for_student?: boolean | null
          from_location?: string | null
          id?: string
          passengers?: number | null
          preferred_date?: string | null
          status?: string | null
          student_id: string
          to_location?: string | null
          updated_at?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          enabled_for_student?: boolean | null
          from_location?: string | null
          id?: string
          passengers?: number | null
          preferred_date?: string | null
          status?: string | null
          student_id?: string
          to_location?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transfer_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      universities: {
        Row: {
          city: string | null
          created_at: string | null
          description: string | null
          dormitory_types: Json | null
          id: string
          name: string
          name_cn: string | null
          name_en: string | null
          programs: Json | null
          updated_at: string | null
        }
        Insert: {
          city?: string | null
          created_at?: string | null
          description?: string | null
          dormitory_types?: Json | null
          id?: string
          name: string
          name_cn?: string | null
          name_en?: string | null
          programs?: Json | null
          updated_at?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string | null
          description?: string | null
          dormitory_types?: Json | null
          id?: string
          name?: string
          name_cn?: string | null
          name_en?: string | null
          programs?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      useful_files: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          downloads: number | null
          file_size: number | null
          file_type: string | null
          id: string
          is_important: boolean | null
          name: string
          s3_bucket: string
          s3_key: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          downloads?: number | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          is_important?: boolean | null
          name: string
          s3_bucket: string
          s3_key: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          downloads?: number | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          is_important?: boolean | null
          name?: string
          s3_bucket?: string
          s3_key?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      visa_info: {
        Row: {
          checklist_s3_bucket: string | null
          checklist_s3_key: string | null
          content: string
          id: string
          updated_at: string | null
        }
        Insert: {
          checklist_s3_bucket?: string | null
          checklist_s3_key?: string | null
          content: string
          id?: string
          updated_at?: string | null
        }
        Update: {
          checklist_s3_bucket?: string | null
          checklist_s3_key?: string | null
          content?: string
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      visa_requests: {
        Row: {
          city: string | null
          created_at: string | null
          id: string
          preferred_date: string | null
          status: string | null
          student_id: string
          updated_at: string | null
          visa_type: string | null
        }
        Insert: {
          city?: string | null
          created_at?: string | null
          id?: string
          preferred_date?: string | null
          status?: string | null
          student_id: string
          updated_at?: string | null
          visa_type?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string | null
          id?: string
          preferred_date?: string | null
          status?: string | null
          student_id?: string
          updated_at?: string | null
          visa_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visa_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admission_modules: {
        Row: {
          id: string
          name: string
          description: string | null
          goal: string | null
          order_num: number
          is_visible: boolean
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          goal?: string | null
          order_num?: number
          is_visible?: boolean
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          goal?: string | null
          order_num?: number
          is_visible?: boolean
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      admission_lessons: {
        Row: {
          id: string
          module_id: string
          name: string
          description: string | null
          video_url: string | null
          duration_minutes: number | null
          homework_duration_minutes: number | null
          order_num: number
          is_visible: boolean
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          module_id: string
          name: string
          description?: string | null
          video_url?: string | null
          duration_minutes?: number | null
          homework_duration_minutes?: number | null
          order_num?: number
          is_visible?: boolean
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          module_id?: string
          name?: string
          description?: string | null
          video_url?: string | null
          duration_minutes?: number | null
          homework_duration_minutes?: number | null
          order_num?: number
          is_visible?: boolean
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admission_lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "admission_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      admission_materials: {
        Row: {
          id: string
          lesson_id: string
          name: string
          description: string | null
          material_type: string
          s3_bucket: string
          s3_key: string
          file_size: number | null
          mime_type: string | null
          order_num: number
          created_at: string | null
        }
        Insert: {
          id?: string
          lesson_id: string
          name: string
          description?: string | null
          material_type?: string
          s3_bucket: string
          s3_key: string
          file_size?: number | null
          mime_type?: string | null
          order_num?: number
          created_at?: string | null
        }
        Update: {
          id?: string
          lesson_id?: string
          name?: string
          description?: string | null
          material_type?: string
          s3_bucket?: string
          s3_key?: string
          file_size?: number | null
          mime_type?: string | null
          order_num?: number
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admission_materials_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "admission_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      admission_homework_items: {
        Row: {
          id: string
          lesson_id: string
          name: string
          description: string | null
          order_num: number
          created_at: string | null
        }
        Insert: {
          id?: string
          lesson_id: string
          name: string
          description?: string | null
          order_num?: number
          created_at?: string | null
        }
        Update: {
          id?: string
          lesson_id?: string
          name?: string
          description?: string | null
          order_num?: number
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admission_homework_items_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "admission_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      student_lesson_progress: {
        Row: {
          id: string
          student_id: string
          lesson_id: string
          is_completed: boolean
          completed_at: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          student_id: string
          lesson_id: string
          is_completed?: boolean
          completed_at?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          student_id?: string
          lesson_id?: string
          is_completed?: boolean
          completed_at?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_lesson_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "admission_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_submission_timeline: {
        Row: {
          actor_id: string | null
          actor_role: Database["public"]["Enums"]["user_role"] | null
          admin_comment: string | null
          created_at: string
          event_type: string
          file_name: string | null
          from_status: Database["public"]["Enums"]["homework_status"] | null
          id: string
          submission_id: string
          to_status: Database["public"]["Enums"]["homework_status"] | null
        }
        Insert: {
          actor_id?: string | null
          actor_role?: Database["public"]["Enums"]["user_role"] | null
          admin_comment?: string | null
          created_at?: string
          event_type: string
          file_name?: string | null
          from_status?: Database["public"]["Enums"]["homework_status"] | null
          id?: string
          submission_id: string
          to_status?: Database["public"]["Enums"]["homework_status"] | null
        }
        Update: {
          actor_id?: string | null
          actor_role?: Database["public"]["Enums"]["user_role"] | null
          admin_comment?: string | null
          created_at?: string
          event_type?: string
          file_name?: string | null
          from_status?: Database["public"]["Enums"]["homework_status"] | null
          id?: string
          submission_id?: string
          to_status?: Database["public"]["Enums"]["homework_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "homework_submission_timeline_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_submission_timeline_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "student_homework_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      student_homework_submissions: {
        Row: {
          id: string
          student_id: string
          homework_item_id: string
          status: Database["public"]["Enums"]["homework_status"]
          file_name: string | null
          s3_bucket: string | null
          s3_key: string | null
          file_size: number | null
          mime_type: string | null
          admin_comment: string | null
          submitted_at: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          student_id: string
          homework_item_id: string
          status?: Database["public"]["Enums"]["homework_status"]
          file_name?: string | null
          s3_bucket?: string | null
          s3_key?: string | null
          file_size?: number | null
          mime_type?: string | null
          admin_comment?: string | null
          submitted_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          student_id?: string
          homework_item_id?: string
          status?: Database["public"]["Enums"]["homework_status"]
          file_name?: string | null
          s3_bucket?: string | null
          s3_key?: string | null
          file_size?: number | null
          mime_type?: string | null
          admin_comment?: string | null
          submitted_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_homework_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_homework_submissions_homework_item_id_fkey"
            columns: ["homework_item_id"]
            isOneToOne: false
            referencedRelation: "admission_homework_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_homework_submissions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: {
        Args: { user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      application_status:
        | "pending"
        | "documents_requested"
        | "documents_accepted"
        | "preliminary_admission"
        | "invitation_received"
        | "rejected"
      document_type:
        | "passport"
        | "certificate"
        | "study_reference"
        | "criminal_record"
        | "photo"
        | "medical"
        | "motivation_letter"
        | "recommendation"
        | "language_cert"
        | "portfolio"
        | "other"
        | "invitation"
        | "application_form"
      notification_entity_type:
        | "application"
        | "visa"
        | "dormitory"
        | "transfer"
        | "admission"
        | "document"
      notification_type:
        | "application_update"
        | "document_request"
        | "visa_update"
        | "general"
        | "homework_upload"
        | "document_upload"
        | "student_activity"
        | "homework_review"
        | "responsible_assigned"
      user_role: "student" | "admin"
      homework_status: "not_uploaded" | "pending_review" | "needs_revision" | "approved"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      application_status: [
        "pending",
        "review",
        "approved",
        "rejected",
        "documents_received",
        "documents_accepted",
      ],
      document_type: [
        "passport",
        "certificate",
        "study_reference",
        "criminal_record",
        "photo",
        "medical",
        "motivation_letter",
        "recommendation",
        "language_cert",
        "portfolio",
        "other",
        "invitation",
        "application_form",
      ],
      notification_entity_type: [
        "application",
        "visa",
        "dormitory",
        "transfer",
        "admission",
        "document",
      ],
      notification_type: [
        "application_update",
        "document_request",
        "visa_update",
        "general",
        "homework_upload",
        "document_upload",
        "student_activity",
        "homework_review",
        "responsible_assigned",
      ],
      user_role: ["student", "admin"],
      homework_status: ["not_uploaded", "pending_review", "needs_revision", "approved"],
    },
  },
} as const
