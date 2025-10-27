-- Optimization: Merge multiple permissive policies into single policies
-- This improves query performance by reducing policy evaluation overhead

-- =============================================================================
-- PROFILES - Объединяем политики для SELECT и UPDATE
-- =============================================================================

DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

CREATE POLICY "view_profiles" ON public.profiles FOR SELECT
USING (
  (select auth.uid()) = id OR public.is_admin((select auth.uid()))
);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;

CREATE POLICY "update_profiles" ON public.profiles FOR UPDATE
USING (
  (select auth.uid()) = id OR public.is_admin((select auth.uid()))
);

-- =============================================================================
-- APPLICATIONS - Разбиваем FOR ALL, объединяем SELECT
-- =============================================================================

DROP POLICY IF EXISTS "Admins can manage applications" ON public.applications;
DROP POLICY IF EXISTS "Users can view their own applications" ON public.applications;
DROP POLICY IF EXISTS "Admins can view all applications" ON public.applications;

CREATE POLICY "view_applications" ON public.applications FOR SELECT
USING (
  (select auth.uid()) = student_id OR public.is_admin((select auth.uid()))
);

CREATE POLICY "insert_applications" ON public.applications FOR INSERT
WITH CHECK (public.is_admin((select auth.uid())));

CREATE POLICY "update_applications" ON public.applications FOR UPDATE
USING (public.is_admin((select auth.uid())));

CREATE POLICY "delete_applications" ON public.applications FOR DELETE
USING (public.is_admin((select auth.uid())));

-- =============================================================================
-- DOCUMENTS - Объединяем SELECT
-- =============================================================================

DROP POLICY IF EXISTS "Users can view their own documents" ON public.documents;
DROP POLICY IF EXISTS "Admins can view all documents" ON public.documents;

CREATE POLICY "view_documents" ON public.documents FOR SELECT
USING (
  (select auth.uid()) = user_id OR public.is_admin((select auth.uid()))
);

-- =============================================================================
-- APPLICATION_DOCUMENTS - Разбиваем FOR ALL, объединяем SELECT
-- =============================================================================

DROP POLICY IF EXISTS "Admins can manage application documents" ON public.application_documents;
DROP POLICY IF EXISTS "Users can view their application documents" ON public.application_documents;

CREATE POLICY "view_application_documents" ON public.application_documents FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.applications
    WHERE applications.id = application_documents.application_id
      AND applications.student_id = (select auth.uid())
  ) OR public.is_admin((select auth.uid()))
);

CREATE POLICY "insert_application_documents" ON public.application_documents FOR INSERT
WITH CHECK (public.is_admin((select auth.uid())));

CREATE POLICY "update_application_documents" ON public.application_documents FOR UPDATE
USING (public.is_admin((select auth.uid())));

CREATE POLICY "delete_application_documents" ON public.application_documents FOR DELETE
USING (public.is_admin((select auth.uid())));

-- =============================================================================
-- NOTIFICATIONS - Объединяем SELECT
-- =============================================================================

DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Admins can view all notifications" ON public.notifications;

CREATE POLICY "view_notifications" ON public.notifications FOR SELECT
USING (
  (select auth.uid()) = user_id OR public.is_admin((select auth.uid()))
);

-- =============================================================================
-- ERROR_LOGS - Объединяем SELECT и INSERT
-- =============================================================================

DROP POLICY IF EXISTS "Users can view their own error logs" ON public.error_logs;
DROP POLICY IF EXISTS "Admins can view all error logs" ON public.error_logs;

CREATE POLICY "view_error_logs" ON public.error_logs FOR SELECT
TO authenticated
USING (
  user_id = (select auth.uid()) OR public.is_admin((select auth.uid()))
);

DROP POLICY IF EXISTS "Anonymous users can insert error logs" ON public.error_logs;
DROP POLICY IF EXISTS "Authenticated users can insert error logs" ON public.error_logs;

CREATE POLICY "insert_error_logs" ON public.error_logs FOR INSERT
TO anon
WITH CHECK (true);

CREATE POLICY "insert_error_logs_auth" ON public.error_logs FOR INSERT
TO authenticated
WITH CHECK (true);

-- =============================================================================
-- UNIVERSITIES - Разбиваем FOR ALL, объединяем SELECT
-- =============================================================================

DROP POLICY IF EXISTS "Admins can manage universities" ON public.universities;
DROP POLICY IF EXISTS "Everyone can view universities" ON public.universities;

CREATE POLICY "view_universities" ON public.universities FOR SELECT
USING (true); -- Everyone can view

CREATE POLICY "insert_universities" ON public.universities FOR INSERT
WITH CHECK (public.is_admin((select auth.uid())));

CREATE POLICY "update_universities" ON public.universities FOR UPDATE
USING (public.is_admin((select auth.uid())));

CREATE POLICY "delete_universities" ON public.universities FOR DELETE
USING (public.is_admin((select auth.uid())));

-- =============================================================================
-- FILE_CATEGORIES - Разбиваем FOR ALL, объединяем SELECT
-- =============================================================================

DROP POLICY IF EXISTS "Admins can manage categories" ON public.file_categories;
DROP POLICY IF EXISTS "Everyone can view categories" ON public.file_categories;

CREATE POLICY "view_file_categories" ON public.file_categories FOR SELECT
USING (true); -- Everyone can view

CREATE POLICY "insert_file_categories" ON public.file_categories FOR INSERT
WITH CHECK (public.is_admin((select auth.uid())));

CREATE POLICY "update_file_categories" ON public.file_categories FOR UPDATE
USING (public.is_admin((select auth.uid())));

CREATE POLICY "delete_file_categories" ON public.file_categories FOR DELETE
USING (public.is_admin((select auth.uid())));

-- =============================================================================
-- CURRENCY_EXCHANGE_INFO - Разбиваем FOR ALL, объединяем SELECT
-- =============================================================================

DROP POLICY IF EXISTS "Admins can manage currency info" ON public.currency_exchange_info;
DROP POLICY IF EXISTS "Everyone can view currency info" ON public.currency_exchange_info;

CREATE POLICY "view_currency_info" ON public.currency_exchange_info FOR SELECT
USING (true); -- Everyone can view

CREATE POLICY "insert_currency_info" ON public.currency_exchange_info FOR INSERT
WITH CHECK (public.is_admin((select auth.uid())));

CREATE POLICY "update_currency_info" ON public.currency_exchange_info FOR UPDATE
USING (public.is_admin((select auth.uid())));

CREATE POLICY "delete_currency_info" ON public.currency_exchange_info FOR DELETE
USING (public.is_admin((select auth.uid())));

-- =============================================================================
-- DORMITORY_REQUESTS - Разбиваем FOR ALL, объединяем SELECT и INSERT
-- =============================================================================

DROP POLICY IF EXISTS "Admins can manage dormitory requests" ON public.dormitory_requests;
DROP POLICY IF EXISTS "Users can view their own dormitory requests" ON public.dormitory_requests;
DROP POLICY IF EXISTS "Users can create dormitory requests" ON public.dormitory_requests;

CREATE POLICY "view_dormitory_requests" ON public.dormitory_requests FOR SELECT
USING (
  student_id = (select auth.uid()) OR public.is_admin((select auth.uid()))
);

CREATE POLICY "insert_dormitory_requests" ON public.dormitory_requests FOR INSERT
WITH CHECK (
  student_id = (select auth.uid()) OR public.is_admin((select auth.uid()))
);

CREATE POLICY "update_dormitory_requests" ON public.dormitory_requests FOR UPDATE
USING (public.is_admin((select auth.uid())));

CREATE POLICY "delete_dormitory_requests" ON public.dormitory_requests FOR DELETE
USING (public.is_admin((select auth.uid())));

-- =============================================================================
-- TRANSFER_REQUESTS - Разбиваем FOR ALL, объединяем SELECT и INSERT
-- =============================================================================

DROP POLICY IF EXISTS "Admins can manage transfer requests" ON public.transfer_requests;
DROP POLICY IF EXISTS "Users can view their own transfer requests" ON public.transfer_requests;
DROP POLICY IF EXISTS "Users can create transfer requests" ON public.transfer_requests;

CREATE POLICY "view_transfer_requests" ON public.transfer_requests FOR SELECT
USING (
  student_id = (select auth.uid()) OR public.is_admin((select auth.uid()))
);

CREATE POLICY "insert_transfer_requests" ON public.transfer_requests FOR INSERT
WITH CHECK (
  student_id = (select auth.uid()) OR public.is_admin((select auth.uid()))
);

CREATE POLICY "update_transfer_requests" ON public.transfer_requests FOR UPDATE
USING (public.is_admin((select auth.uid())));

CREATE POLICY "delete_transfer_requests" ON public.transfer_requests FOR DELETE
USING (public.is_admin((select auth.uid())));

-- =============================================================================
-- VISA_REQUESTS - Разбиваем FOR ALL, объединяем SELECT и INSERT
-- =============================================================================

DROP POLICY IF EXISTS "Admins can manage all visa requests" ON public.visa_requests;
DROP POLICY IF EXISTS "Users can view their own visa requests" ON public.visa_requests;
DROP POLICY IF EXISTS "Users can create visa requests" ON public.visa_requests;

CREATE POLICY "view_visa_requests" ON public.visa_requests FOR SELECT
USING (
  student_id = (select auth.uid()) OR public.is_admin((select auth.uid()))
);

CREATE POLICY "insert_visa_requests" ON public.visa_requests FOR INSERT
WITH CHECK (
  student_id = (select auth.uid()) OR public.is_admin((select auth.uid()))
);

CREATE POLICY "update_visa_requests" ON public.visa_requests FOR UPDATE
USING (public.is_admin((select auth.uid())));

CREATE POLICY "delete_visa_requests" ON public.visa_requests FOR DELETE
USING (public.is_admin((select auth.uid())));

-- =============================================================================
-- VISA_INFO - Разбиваем FOR ALL
-- =============================================================================

DROP POLICY IF EXISTS "Admins can manage visa info" ON public.visa_info;

CREATE POLICY "insert_visa_info" ON public.visa_info FOR INSERT
WITH CHECK (public.is_admin((select auth.uid())));

CREATE POLICY "update_visa_info" ON public.visa_info FOR UPDATE
USING (public.is_admin((select auth.uid())));

CREATE POLICY "delete_visa_info" ON public.visa_info FOR DELETE
USING (public.is_admin((select auth.uid())));

-- Комментарии
COMMENT ON POLICY "view_profiles" ON public.profiles IS 'Optimized: Users see own profile, admins see all';
COMMENT ON POLICY "update_profiles" ON public.profiles IS 'Optimized: Users update own profile, admins update all';
COMMENT ON POLICY "view_applications" ON public.applications IS 'Optimized: Users see own applications, admins see all';
