-- Error Logging System
-- Таблица для хранения всех ошибок приложения (frontend + edge functions)

CREATE TABLE IF NOT EXISTS error_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Контекст ошибки
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  session_id TEXT, -- для отслеживания сессии пользователя

  -- Информация об ошибке
  error_level TEXT NOT NULL CHECK (error_level IN ('info', 'warning', 'error', 'critical')),
  error_message TEXT NOT NULL,
  error_stack TEXT,
  error_type TEXT, -- TypeError, ReferenceError, Custom, etc.

  -- Контекст приложения
  source TEXT NOT NULL CHECK (source IN ('frontend', 'edge_function', 'api')),
  url TEXT, -- URL страницы где произошла ошибка
  component_name TEXT, -- React компонент
  function_name TEXT, -- Edge function name

  -- Техническая информация
  browser_info JSONB, -- user agent, browser version, etc.
  device_info JSONB, -- screen size, device type, etc.

  -- Дополнительные данные
  additional_data JSONB -- любые дополнительные данные
);

-- Индексы для быстрого поиска
CREATE INDEX idx_error_logs_created_at ON error_logs(created_at DESC);
CREATE INDEX idx_error_logs_user_id ON error_logs(user_id);
CREATE INDEX idx_error_logs_level ON error_logs(error_level);
CREATE INDEX idx_error_logs_source ON error_logs(source);

-- RLS политики
ALTER TABLE error_logs ENABLE ROW LEVEL SECURITY;

-- Админы видят все ошибки
CREATE POLICY "Admins can view all error logs"
  ON error_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.role = 'admin'
    )
  );

-- Пользователи видят только свои ошибки
CREATE POLICY "Users can view their own error logs"
  ON error_logs FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- Любой аутентифицированный пользователь может создавать логи
CREATE POLICY "Authenticated users can insert error logs"
  ON error_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Анонимные пользователи тоже могут писать ошибки (для страницы логина)
CREATE POLICY "Anonymous users can insert error logs"
  ON error_logs FOR INSERT
  TO anon
  WITH CHECK (true);

-- Функция для автоматической очистки старых логов (>30 дней)
CREATE OR REPLACE FUNCTION public.cleanup_old_error_logs()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.error_logs
  WHERE created_at < NOW() - INTERVAL '30 days';
END;
$$;

-- Комментарии для документации
COMMENT ON TABLE error_logs IS 'Хранит все ошибки приложения для мониторинга и отладки';
COMMENT ON COLUMN error_logs.error_level IS 'Уровень критичности: info, warning, error, critical';
COMMENT ON COLUMN error_logs.source IS 'Источник ошибки: frontend, edge_function, api';
COMMENT ON COLUMN error_logs.session_id IS 'ID сессии для группировки ошибок одного пользователя';
