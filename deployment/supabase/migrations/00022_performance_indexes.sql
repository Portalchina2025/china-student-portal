-- Performance indexes for existing tables
-- This migration adds indexes that were missing from initial migrations

-- Profiles indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_role_created ON public.profiles(role, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- Universities indexes
CREATE INDEX IF NOT EXISTS idx_universities_city ON public.universities(city);
CREATE INDEX IF NOT EXISTS idx_universities_name ON public.universities(name_en);

-- Applications indexes
CREATE INDEX IF NOT EXISTS idx_applications_created_at ON public.applications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_student_status ON public.applications(student_id, status);

-- Documents indexes
CREATE INDEX IF NOT EXISTS idx_documents_document_type ON public.documents(document_type);
CREATE INDEX IF NOT EXISTS idx_documents_uploaded_at ON public.documents(uploaded_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_user_type ON public.documents(user_id, document_type);

-- Useful files indexes
CREATE INDEX IF NOT EXISTS idx_useful_files_created_at ON public.useful_files(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_useful_files_active_category ON public.useful_files(category) WHERE is_active = true;

-- Visa requests indexes
CREATE INDEX IF NOT EXISTS idx_visa_requests_current_step ON public.visa_requests(current_step);

-- Notifications indexes (partial index for unread)
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id) WHERE read = false;

