-- Create enum types
CREATE TYPE application_status AS ENUM ('pending', 'review', 'approved', 'rejected', 'documents_received', 'documents_accepted');
CREATE TYPE notification_type AS ENUM ('application_update', 'document_request', 'visa_update', 'general');
CREATE TYPE document_type AS ENUM ('passport', 'certificate', 'photo', 'medical', 'motivation_letter', 'recommendation', 'language_cert', 'other');
CREATE TYPE user_role AS ENUM ('student', 'admin');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  city TEXT,
  birth_date DATE,
  comment TEXT,
  status TEXT DEFAULT 'active',
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  role user_role DEFAULT 'student',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create universities table
CREATE TABLE public.universities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_en TEXT,
  name_cn TEXT,
  city TEXT,
  description TEXT,
  programs JSONB DEFAULT '[]',
  dormitory_types JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create documents table (metadata for S3)
CREATE TABLE public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  document_type document_type NOT NULL,
  name TEXT NOT NULL,
  s3_key TEXT NOT NULL,
  s3_bucket TEXT NOT NULL,
  file_size BIGINT,
  mime_type TEXT,
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  uploaded_by UUID REFERENCES public.profiles(id)
);

-- Create applications table
CREATE TABLE public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  university_id UUID REFERENCES public.universities(id) ON DELETE CASCADE NOT NULL,
  program TEXT NOT NULL,
  status application_status DEFAULT 'pending',
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  deadline DATE,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  manager_comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create application_documents junction table
CREATE TABLE public.application_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID REFERENCES public.applications(id) ON DELETE CASCADE NOT NULL,
  document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE NOT NULL,
  is_required BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create visa_requests table
CREATE TABLE public.visa_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  visa_type TEXT DEFAULT 'X1',
  city TEXT,
  preferred_date DATE,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create partnership_requests table
CREATE TABLE public.partnership_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT,
  telegram TEXT,
  instagram TEXT,
  tiktok TEXT,
  other_social TEXT,
  comment TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create dormitory_requests table
CREATE TABLE public.dormitory_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  university_id UUID REFERENCES public.universities(id) ON DELETE CASCADE,
  room_type TEXT,
  comment TEXT,
  status TEXT DEFAULT 'pending',
  enabled_for_student BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create transfer_requests table
CREATE TABLE public.transfer_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  from_location TEXT,
  to_location TEXT,
  preferred_date DATE,
  passengers INTEGER DEFAULT 1,
  comment TEXT,
  status TEXT DEFAULT 'pending',
  enabled_for_student BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create useful_files table
CREATE TABLE public.useful_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  s3_key TEXT NOT NULL,
  s3_bucket TEXT NOT NULL,
  file_size BIGINT,
  file_type TEXT,
  downloads INTEGER DEFAULT 0,
  is_important BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create visa_info table
CREATE TABLE public.visa_info (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  checklist_s3_key TEXT,
  checklist_s3_bucket TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create currency_exchange_info table
CREATE TABLE public.currency_exchange_info (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  guide_s3_key TEXT,
  guide_s3_bucket TEXT,
  telegram_contact TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visa_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partnership_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dormitory_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transfer_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.useful_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visa_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.currency_exchange_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = user_id AND role = 'admin'
  );
$$;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE USING (public.is_admin(auth.uid()));
CREATE POLICY "Admins can insert profiles" ON public.profiles FOR INSERT WITH CHECK (public.is_admin(auth.uid()));

-- RLS Policies for universities
CREATE POLICY "Everyone can view universities" ON public.universities FOR SELECT USING (true);
CREATE POLICY "Admins can manage universities" ON public.universities FOR ALL USING (public.is_admin(auth.uid()));

-- RLS Policies for documents
CREATE POLICY "Users can view their own documents" ON public.documents FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all documents" ON public.documents FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY "Users can insert their own documents" ON public.documents FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can insert any documents" ON public.documents FOR INSERT WITH CHECK (public.is_admin(auth.uid()));

-- RLS Policies for applications
CREATE POLICY "Users can view their own applications" ON public.applications FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "Admins can view all applications" ON public.applications FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY "Admins can manage applications" ON public.applications FOR ALL USING (public.is_admin(auth.uid()));

-- RLS Policies for application_documents
CREATE POLICY "Users can view their application documents" ON public.application_documents FOR SELECT 
  USING (EXISTS (SELECT 1 FROM public.applications WHERE id = application_id AND student_id = auth.uid()));
CREATE POLICY "Admins can manage application documents" ON public.application_documents FOR ALL USING (public.is_admin(auth.uid()));

-- RLS Policies for visa_requests
CREATE POLICY "Users can view their own visa requests" ON public.visa_requests FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "Users can create visa requests" ON public.visa_requests FOR INSERT WITH CHECK (auth.uid() = student_id);
CREATE POLICY "Admins can manage all visa requests" ON public.visa_requests FOR ALL USING (public.is_admin(auth.uid()));

-- RLS Policies for partnership_requests
CREATE POLICY "Users can create partnership requests" ON public.partnership_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can view all partnership requests" ON public.partnership_requests FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY "Admins can update partnership requests" ON public.partnership_requests FOR UPDATE USING (public.is_admin(auth.uid()));

-- RLS Policies for dormitory_requests
CREATE POLICY "Users can view their own dormitory requests" ON public.dormitory_requests FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "Users can create dormitory requests" ON public.dormitory_requests FOR INSERT WITH CHECK (auth.uid() = student_id);
CREATE POLICY "Admins can manage dormitory requests" ON public.dormitory_requests FOR ALL USING (public.is_admin(auth.uid()));

-- RLS Policies for transfer_requests
CREATE POLICY "Users can view their own transfer requests" ON public.transfer_requests FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "Users can create transfer requests" ON public.transfer_requests FOR INSERT WITH CHECK (auth.uid() = student_id);
CREATE POLICY "Admins can manage transfer requests" ON public.transfer_requests FOR ALL USING (public.is_admin(auth.uid()));

-- RLS Policies for useful_files
CREATE POLICY "Everyone can view useful files" ON public.useful_files FOR SELECT USING (true);
CREATE POLICY "Admins can manage useful files" ON public.useful_files FOR ALL USING (public.is_admin(auth.uid()));

-- RLS Policies for visa_info
CREATE POLICY "Everyone can view visa info" ON public.visa_info FOR SELECT USING (true);
CREATE POLICY "Admins can manage visa info" ON public.visa_info FOR ALL USING (public.is_admin(auth.uid()));

-- RLS Policies for currency_exchange_info
CREATE POLICY "Everyone can view currency info" ON public.currency_exchange_info FOR SELECT USING (true);
CREATE POLICY "Admins can manage currency info" ON public.currency_exchange_info FOR ALL USING (public.is_admin(auth.uid()));

-- RLS Policies for notifications
CREATE POLICY "Users can view their own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can create notifications" ON public.notifications FOR INSERT WITH CHECK (public.is_admin(auth.uid()));

-- Create trigger for updating updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_universities_updated_at BEFORE UPDATE ON public.universities FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_visa_requests_updated_at BEFORE UPDATE ON public.visa_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_partnership_requests_updated_at BEFORE UPDATE ON public.partnership_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_dormitory_requests_updated_at BEFORE UPDATE ON public.dormitory_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_transfer_requests_updated_at BEFORE UPDATE ON public.transfer_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_useful_files_updated_at BEFORE UPDATE ON public.useful_files FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert initial visa and currency info
INSERT INTO public.visa_info (content) VALUES ('Информация о визе будет добавлена администратором');
INSERT INTO public.currency_exchange_info (content, telegram_contact) VALUES ('Информация об обмене валют будет добавлена администратором', '@china_exchange_bot');