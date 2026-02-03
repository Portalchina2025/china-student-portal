-- Admission modules and lessons for student onboarding course
-- This migration creates tables for the "Поступление" section

-- Enum for homework submission status
DO $$ BEGIN
  CREATE TYPE homework_status AS ENUM (
    'not_uploaded',    -- Не загружено (по умолчанию)
    'pending_review',  -- На проверке (после загрузки студентом)
    'needs_revision',  -- На доработке (проставляется админом)
    'approved'         -- Утверждено (проставляется админом)
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Modules table (Модули курса)
CREATE TABLE IF NOT EXISTS admission_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  goal TEXT, -- Цель модуля
  order_num INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Lessons table (Уроки внутри модулей)
CREATE TABLE IF NOT EXISTS admission_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES admission_modules(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  video_url TEXT, -- Ссылка на видео (текстовое поле для вставки)
  duration_minutes INTEGER DEFAULT 0,
  homework_duration_minutes INTEGER DEFAULT 0,
  order_num INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Materials table (Материалы уроков - инструкции, шаблоны)
CREATE TABLE IF NOT EXISTS admission_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES admission_lessons(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  material_type VARCHAR(50) NOT NULL DEFAULT 'instruction', -- instruction, template, example, other
  s3_bucket VARCHAR(255) NOT NULL,
  s3_key VARCHAR(500) NOT NULL,
  file_size INTEGER,
  mime_type VARCHAR(100),
  order_num INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Homework items table (Пункты домашнего задания - что надо загрузить)
CREATE TABLE IF NOT EXISTS admission_homework_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES admission_lessons(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  order_num INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Student lesson progress (Прогресс студента по урокам)
CREATE TABLE IF NOT EXISTS student_lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES admission_lessons(id) ON DELETE CASCADE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, lesson_id)
);

-- Student homework submissions (Загруженные студентом файлы ДЗ)
CREATE TABLE IF NOT EXISTS student_homework_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  homework_item_id UUID NOT NULL REFERENCES admission_homework_items(id) ON DELETE CASCADE,
  status homework_status NOT NULL DEFAULT 'not_uploaded',
  file_name VARCHAR(255),
  s3_bucket VARCHAR(255),
  s3_key VARCHAR(500),
  file_size INTEGER,
  mime_type VARCHAR(100),
  admin_comment TEXT,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, homework_item_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_admission_lessons_module_id ON admission_lessons(module_id);
CREATE INDEX IF NOT EXISTS idx_admission_materials_lesson_id ON admission_materials(lesson_id);
CREATE INDEX IF NOT EXISTS idx_admission_homework_items_lesson_id ON admission_homework_items(lesson_id);
CREATE INDEX IF NOT EXISTS idx_student_lesson_progress_student_id ON student_lesson_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_student_lesson_progress_lesson_id ON student_lesson_progress(lesson_id);
CREATE INDEX IF NOT EXISTS idx_student_homework_submissions_student_id ON student_homework_submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_student_homework_submissions_homework_item_id ON student_homework_submissions(homework_item_id);
CREATE INDEX IF NOT EXISTS idx_student_homework_submissions_status ON student_homework_submissions(status);

-- RLS Policies

-- Enable RLS
ALTER TABLE admission_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE admission_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE admission_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE admission_homework_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_homework_submissions ENABLE ROW LEVEL SECURITY;

-- Modules: everyone can read visible, admins can do everything
CREATE POLICY "Anyone can view visible modules" ON admission_modules
  FOR SELECT USING (is_visible = true OR is_admin(auth.uid()));

CREATE POLICY "Admins can manage modules" ON admission_modules
  FOR ALL USING (is_admin(auth.uid()));

-- Lessons: everyone can read visible, admins can do everything
CREATE POLICY "Anyone can view visible lessons" ON admission_lessons
  FOR SELECT USING (is_visible = true OR is_admin(auth.uid()));

CREATE POLICY "Admins can manage lessons" ON admission_lessons
  FOR ALL USING (is_admin(auth.uid()));

-- Materials: everyone can read
CREATE POLICY "Anyone can view materials" ON admission_materials
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage materials" ON admission_materials
  FOR ALL USING (is_admin(auth.uid()));

-- Homework items: everyone can read
CREATE POLICY "Anyone can view homework items" ON admission_homework_items
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage homework items" ON admission_homework_items
  FOR ALL USING (is_admin(auth.uid()));

-- Student progress: students can view/update their own, admins can see all
CREATE POLICY "Students can view own progress" ON student_lesson_progress
  FOR SELECT USING (student_id = auth.uid() OR is_admin(auth.uid()));

CREATE POLICY "Students can update own progress" ON student_lesson_progress
  FOR INSERT WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can modify own progress" ON student_lesson_progress
  FOR UPDATE USING (student_id = auth.uid());

CREATE POLICY "Admins can manage all progress" ON student_lesson_progress
  FOR ALL USING (is_admin(auth.uid()));

-- Homework submissions: students can view/update their own, admins can see/update all
CREATE POLICY "Students can view own submissions" ON student_homework_submissions
  FOR SELECT USING (student_id = auth.uid() OR is_admin(auth.uid()));

CREATE POLICY "Students can create own submissions" ON student_homework_submissions
  FOR INSERT WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can update own submissions" ON student_homework_submissions
  FOR UPDATE USING (student_id = auth.uid() AND status IN ('not_uploaded', 'needs_revision'));

CREATE POLICY "Admins can manage all submissions" ON student_homework_submissions
  FOR ALL USING (is_admin(auth.uid()));

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_admission_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_admission_modules_updated_at ON admission_modules;
CREATE TRIGGER update_admission_modules_updated_at
  BEFORE UPDATE ON admission_modules
  FOR EACH ROW EXECUTE FUNCTION update_admission_updated_at();

DROP TRIGGER IF EXISTS update_admission_lessons_updated_at ON admission_lessons;
CREATE TRIGGER update_admission_lessons_updated_at
  BEFORE UPDATE ON admission_lessons
  FOR EACH ROW EXECUTE FUNCTION update_admission_updated_at();

DROP TRIGGER IF EXISTS update_student_lesson_progress_updated_at ON student_lesson_progress;
CREATE TRIGGER update_student_lesson_progress_updated_at
  BEFORE UPDATE ON student_lesson_progress
  FOR EACH ROW EXECUTE FUNCTION update_admission_updated_at();

DROP TRIGGER IF EXISTS update_student_homework_submissions_updated_at ON student_homework_submissions;
CREATE TRIGGER update_student_homework_submissions_updated_at
  BEFORE UPDATE ON student_homework_submissions
  FOR EACH ROW EXECUTE FUNCTION update_admission_updated_at();

-- Grant permissions
GRANT ALL ON admission_modules TO authenticated;
GRANT ALL ON admission_lessons TO authenticated;
GRANT ALL ON admission_materials TO authenticated;
GRANT ALL ON admission_homework_items TO authenticated;
GRANT ALL ON student_lesson_progress TO authenticated;
GRANT ALL ON student_homework_submissions TO authenticated;
