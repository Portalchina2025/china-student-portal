-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
CREATE TYPE user_role AS ENUM ('student', 'admin');
CREATE TYPE application_status AS ENUM ('under_review', 'documents_accepted', 'rejected', 'enrolled');
CREATE TYPE notification_type AS ENUM ('info', 'success', 'warning', 'error');

-- Profiles table (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  email TEXT UNIQUE,
  phone TEXT,
  city TEXT,
  birth_date DATE,
  role user_role DEFAULT 'student',
  avatar_url TEXT,
  comment TEXT,
  has_dormitory BOOLEAN DEFAULT FALSE,
  has_transfer BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Universities table
CREATE TABLE universities (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  name_en TEXT,
  city TEXT,
  country TEXT DEFAULT 'China',
  description TEXT,
  website TEXT,
  logo_url TEXT,
  has_dormitory BOOLEAN DEFAULT TRUE,
  dormitory_types TEXT[], -- ['2-bed', '3-bed', '4-bed']
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Applications table
CREATE TABLE applications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  university_id UUID REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
  status application_status DEFAULT 'under_review',
  timeline JSONB DEFAULT '[]'::JSONB, -- Array of timeline events [{date, title, status}]
  deadline DATE,
  manager_comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Documents table (base documents for students)
CREATE TABLE documents (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  document_type TEXT NOT NULL, -- 'passport', 'certificate', etc.
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Application documents table (documents specific to an application)
CREATE TABLE application_documents (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  application_id UUID REFERENCES applications(id) ON DELETE CASCADE NOT NULL,
  document_type TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Visa requests table
CREATE TABLE visa_requests (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  request_type TEXT DEFAULT 'visa_center', -- 'self_service' or 'visa_center'
  status TEXT DEFAULT 'pending',
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Partnership requests table
CREATE TABLE partnership_requests (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  telegram TEXT,
  instagram TEXT,
  tiktok TEXT,
  comment TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Useful files table
CREATE TABLE useful_files (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  category TEXT,
  is_public BOOLEAN DEFAULT TRUE,
  uploaded_by UUID REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Visa info table (single row for visa instructions)
CREATE TABLE visa_info (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  description TEXT,
  instruction_file_url TEXT,
  instruction_file_name TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Currency exchange info table (single row)
CREATE TABLE currency_exchange_info (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  description TEXT,
  instruction_file_url TEXT,
  instruction_file_name TEXT,
  telegram_contact TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Dormitory requests table
CREATE TABLE dormitory_requests (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  university_id UUID REFERENCES universities(id) ON DELETE CASCADE,
  room_type TEXT, -- '2-bed', '3-bed', '4-bed'
  comment TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Transfer requests table
CREATE TABLE transfer_requests (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  comment TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notifications table
CREATE TABLE notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type notification_type DEFAULT 'info',
  is_read BOOLEAN DEFAULT FALSE,
  action_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  read_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes for better performance
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_applications_student_id ON applications(student_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_applications_deadline ON applications(deadline);
CREATE INDEX idx_notifications_student_id ON notifications(student_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_documents_student_id ON documents(student_id);
CREATE INDEX idx_useful_files_category ON useful_files(category);

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE visa_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE partnership_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE useful_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE visa_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE currency_exchange_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE dormitory_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE transfer_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update all profiles" ON profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can insert profiles" ON profiles
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for universities
CREATE POLICY "Anyone authenticated can view universities" ON universities
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins can manage universities" ON universities
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for applications
CREATE POLICY "Students can view own applications" ON applications
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Admins can view all applications" ON applications
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can manage applications" ON applications
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for documents
CREATE POLICY "Students can view own documents" ON documents
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Admins can view all documents" ON documents
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can manage documents" ON documents
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for application_documents
CREATE POLICY "Students can view own application documents" ON application_documents
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM applications
      WHERE applications.id = application_documents.application_id
      AND applications.student_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all application documents" ON application_documents
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can manage application documents" ON application_documents
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for visa_requests
CREATE POLICY "Students can view own visa requests" ON visa_requests
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Students can insert own visa requests" ON visa_requests
  FOR INSERT WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Admins can view all visa requests" ON visa_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can manage visa requests" ON visa_requests
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for partnership_requests
CREATE POLICY "Students can view own partnership requests" ON partnership_requests
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Students can insert partnership requests" ON partnership_requests
  FOR INSERT WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Admins can view all partnership requests" ON partnership_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can manage partnership requests" ON partnership_requests
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for useful_files
CREATE POLICY "Anyone authenticated can view files" ON useful_files
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins can manage files" ON useful_files
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for visa_info
CREATE POLICY "Anyone authenticated can view visa info" ON visa_info
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins can manage visa info" ON visa_info
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for currency_exchange_info
CREATE POLICY "Anyone authenticated can view currency info" ON currency_exchange_info
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins can manage currency info" ON currency_exchange_info
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for dormitory_requests
CREATE POLICY "Students can view own dormitory requests" ON dormitory_requests
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Students can insert dormitory requests" ON dormitory_requests
  FOR INSERT WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Admins can view all dormitory requests" ON dormitory_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can manage dormitory requests" ON dormitory_requests
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for transfer_requests
CREATE POLICY "Students can view own transfer requests" ON transfer_requests
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Students can insert transfer requests" ON transfer_requests
  FOR INSERT WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Admins can view all transfer requests" ON transfer_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can manage transfer requests" ON transfer_requests
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for notifications
CREATE POLICY "Students can view own notifications" ON notifications
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Students can update own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = student_id);

CREATE POLICY "Admins can manage notifications" ON notifications
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Functions to automatically update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_universities_updated_at BEFORE UPDATE ON universities
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_useful_files_updated_at BEFORE UPDATE ON useful_files
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_visa_requests_updated_at BEFORE UPDATE ON visa_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_partnership_requests_updated_at BEFORE UPDATE ON partnership_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_dormitory_requests_updated_at BEFORE UPDATE ON dormitory_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transfer_requests_updated_at BEFORE UPDATE ON transfer_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to create student profile when user signs up
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'student'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Insert default visa info
INSERT INTO visa_info (description) 
VALUES ('Процесс получения визы в Китай включает несколько этапов. Вы можете подать документы самостоятельно или через наш Визовый центр.');

-- Insert default currency exchange info
INSERT INTO currency_exchange_info (description, telegram_contact) 
VALUES ('Мы предлагаем удобный сервис обмена валюты для студентов.', '@currency_exchange_cn');

-- Insert sample universities
INSERT INTO universities (name, name_en, city, description, dormitory_types) VALUES 
('Пекинский университет', 'Peking University', 'Пекин', 'Один из ведущих университетов Китая с богатой историей', ARRAY['2-bed', '3-bed', '4-bed']),
('Университет Цинхуа', 'Tsinghua University', 'Пекин', 'Технический университет мирового уровня', ARRAY['2-bed', '4-bed']),
('Университет Фудань', 'Fudan University', 'Шанхай', 'Комплексный исследовательский университет', ARRAY['2-bed', '3-bed']),
('Шанхайский университет', 'Shanghai University', 'Шанхай', 'Престижный университет в Шанхае', ARRAY['3-bed', '4-bed']),
('Чжэцзянский университет', 'Zhejiang University', 'Ханчжоу', 'Один из лучших университетов Китая', ARRAY['2-bed', '3-bed', '4-bed']);
