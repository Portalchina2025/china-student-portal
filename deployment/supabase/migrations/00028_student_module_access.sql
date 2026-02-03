-- Student module access - персональный доступ студентов к модулям
-- Позволяет админу включать/выключать модули для конкретного студента

CREATE TABLE IF NOT EXISTS student_module_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES admission_modules(id) ON DELETE CASCADE,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  enabled_at TIMESTAMPTZ DEFAULT NOW(),
  enabled_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, module_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_student_module_access_student_id ON student_module_access(student_id);
CREATE INDEX IF NOT EXISTS idx_student_module_access_module_id ON student_module_access(module_id);

-- RLS
ALTER TABLE student_module_access ENABLE ROW LEVEL SECURITY;

-- Студенты могут видеть свой доступ
CREATE POLICY "Students can view own module access" ON student_module_access
  FOR SELECT USING (student_id = auth.uid() OR is_admin(auth.uid()));

-- Только админы могут управлять доступом
CREATE POLICY "Admins can manage module access" ON student_module_access
  FOR ALL USING (is_admin(auth.uid()));

-- Trigger для updated_at
DROP TRIGGER IF EXISTS update_student_module_access_updated_at ON student_module_access;
CREATE TRIGGER update_student_module_access_updated_at
  BEFORE UPDATE ON student_module_access
  FOR EACH ROW EXECUTE FUNCTION update_admission_updated_at();

-- Grant permissions
GRANT ALL ON student_module_access TO authenticated;

-- Функция для проверки доступа студента к модулю
-- Логика: если есть персональная настройка - используем её, иначе глобальная видимость модуля
CREATE OR REPLACE FUNCTION check_student_module_access(p_student_id UUID, p_module_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_personal_access BOOLEAN;
  v_global_visible BOOLEAN;
BEGIN
  -- Проверяем персональную настройку
  SELECT is_enabled INTO v_personal_access
  FROM student_module_access
  WHERE student_id = p_student_id AND module_id = p_module_id;
  
  -- Если есть персональная настройка - возвращаем её
  IF v_personal_access IS NOT NULL THEN
    RETURN v_personal_access;
  END IF;
  
  -- Иначе проверяем глобальную видимость модуля
  SELECT is_visible INTO v_global_visible
  FROM admission_modules
  WHERE id = p_module_id;
  
  RETURN COALESCE(v_global_visible, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
