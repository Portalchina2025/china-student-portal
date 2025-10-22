import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import AuthGuard from "@/components/AuthGuard";
import ErrorBoundary from "@/components/ErrorBoundary";
import Layout from "@/components/Layout";
import AdminLayout from "@/components/AdminLayout";
import { QUERY_CONFIG } from "@/lib/constants";

// Loading component
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
  </div>
);

// Auth pages - загружаются всегда
import Login from "./pages/Login";
import AdminLogin from "./pages/AdminLogin";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";

// Student pages - lazy load with prefetch loaders
const Applications = lazy(() => import("./pages/Applications"));
const PartnershipApplication = lazy(() => import("./pages/PartnershipApplication"));
const Visa = lazy(() => import("./pages/Visa"));
const CurrencyExchange = lazy(() => import("./pages/CurrencyExchange"));
const Notifications = lazy(() => import("./pages/Notifications"));
const UsefulFiles = lazy(() => import("./pages/UsefulFiles"));
const Dormitory = lazy(() => import("./pages/Dormitory"));
const Transfer = lazy(() => import("./pages/Transfer"));
const Profile = lazy(() => import("./pages/Profile"));

// Admin pages - lazy load with prefetch loaders
const AdminDashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminStudents = lazy(() => import("./pages/admin/Students"));
const Admins = lazy(() => import("./pages/admin/Admins"));
const Universities = lazy(() => import("./pages/admin/Universities"));
const UniversityImport = lazy(() => import("./pages/admin/UniversityImport"));
const AdminApplications = lazy(() => import("./pages/admin/AdminApplications"));
const AdminDormitories = lazy(() => import("./pages/admin/AdminDormitories"));
const AdminTransfers = lazy(() => import("./pages/admin/AdminTransfers"));
const AdminReferrals = lazy(() => import("./pages/admin/AdminReferrals"));
const VisaManagement = lazy(() => import("./pages/admin/VisaManagement"));
const FilesManagement = lazy(() => import("./pages/admin/FilesManagement"));
const CurrencyManagement = lazy(() => import("./pages/admin/CurrencyManagement"));
const ActivityHistory = lazy(() => import("./pages/admin/ActivityHistory"));

// Prefetch функции для загрузки в фоне
const prefetchStudentPages = () => {
  // Загружаем все студенческие страницы кроме главной (она уже загружена)
  import("./pages/Profile");
  import("./pages/Notifications");
  import("./pages/Visa");
  import("./pages/UsefulFiles");
  import("./pages/CurrencyExchange");
  import("./pages/PartnershipApplication");
  import("./pages/Dormitory");
  import("./pages/Transfer");
};

const prefetchAdminPages = () => {
  // Загружаем все админские страницы кроме Dashboard (он уже загружен)
  import("./pages/admin/Students");
  import("./pages/admin/Admins");
  import("./pages/admin/Universities");
  import("./pages/admin/UniversityImport");
  import("./pages/admin/AdminApplications");
  import("./pages/admin/AdminDormitories");
  import("./pages/admin/AdminTransfers");
  import("./pages/admin/AdminReferrals");
  import("./pages/admin/VisaManagement");
  import("./pages/admin/FilesManagement");
  import("./pages/admin/CurrencyManagement");
  import("./pages/admin/ActivityHistory");
};

// Оптимизированная конфигурация QueryClient для производительности
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Данные считаются свежими 5 минут (меньше запросов к API)
      staleTime: QUERY_CONFIG.STALE_TIME,
      // Неиспользуемые данные удаляются через 10 минут (экономим память)
      gcTime: QUERY_CONFIG.CACHE_TIME,
      // Не рефетчим при каждом фокусе окна (экономим трафик)
      refetchOnWindowFocus: false,
      // Ретраи только для важных запросов
      retry: 1,
      // Retryполько для сетевых ошибок
      retryOnMount: false,
    },
    mutations: {
      // Оптимистичные обновления для лучшего UX
      retry: 1,
    },
  },
});

// Wrapper для студенческого Layout с prefetch
const StudentLayout = () => {
  useEffect(() => {
    // Через 2 секунды после загрузки начинаем грузить остальные страницы в фоне
    const timer = setTimeout(() => {
      prefetchStudentPages();
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AuthGuard>
      <Layout>
        <Suspense fallback={<div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}>
          <Outlet />
        </Suspense>
      </Layout>
    </AuthGuard>
  );
};

// Wrapper для админского Layout с prefetch
const AdminLayoutWrapper = () => {
  useEffect(() => {
    // Через 2 секунды после загрузки начинаем грузить остальные страницы в фоне
    const timer = setTimeout(() => {
      prefetchAdminPages();
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AuthGuard requiredRole="admin">
      <AdminLayout>
        <Suspense fallback={<div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}>
          <Outlet />
        </Suspense>
      </AdminLayout>
    </AuthGuard>
  );
};

// Wrapper для просмотра админом ЛК студента - использует студенческий Layout
const AdminStudentViewWrapper = () => {
  useEffect(() => {
    // Загружаем студенческие страницы в фоне
    const timer = setTimeout(() => {
      prefetchStudentPages();
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AuthGuard requiredRole="admin">
      <Layout>
        <Suspense fallback={<div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}>
          <Outlet />
        </Suspense>
      </Layout>
    </AuthGuard>
  );
};

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
            <Routes>
            {/* Authentication - без Layout */}
            <Route path="/login" element={<Login />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Student Portal - с общим Layout */}
            <Route element={<StudentLayout />}>
              <Route path="/" element={<Applications />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/visa" element={<Visa />} />
              <Route path="/files" element={<UsefulFiles />} />
              <Route path="/exchange" element={<CurrencyExchange />} />
              <Route path="/partner" element={<PartnershipApplication />} />
              <Route path="/dormitory" element={<Dormitory />} />
              <Route path="/transfer" element={<Transfer />} />
            </Route>

            {/* Admin просмотр ЛК студента - со студенческим Layout */}
            <Route path="/admin/students/:studentId" element={<AdminStudentViewWrapper />}>
              <Route index element={<Applications />} />
              <Route path="profile" element={<Profile />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="visa" element={<Visa />} />
              <Route path="files" element={<UsefulFiles />} />
              <Route path="exchange" element={<CurrencyExchange />} />
              <Route path="dormitory" element={<Dormitory />} />
              <Route path="transfer" element={<Transfer />} />
              <Route path="partner" element={<PartnershipApplication />} />
            </Route>

            {/* Admin Panel - с общим AdminLayout */}
            <Route path="/admin" element={<AdminLayoutWrapper />}>
              <Route index element={<AdminDashboard />} />
              <Route path="students" element={<AdminStudents />} />
              <Route path="admins" element={<Admins />} />
              <Route path="universities" element={<Universities />} />
              <Route path="universities/import" element={<UniversityImport />} />
              <Route path="applications" element={<AdminApplications />} />
              <Route path="dormitories" element={<AdminDormitories />} />
              <Route path="transfers" element={<AdminTransfers />} />
              <Route path="referrals" element={<AdminReferrals />} />
              <Route path="visa" element={<VisaManagement />} />
              <Route path="files" element={<FilesManagement />} />
              <Route path="currency" element={<CurrencyManagement />} />
              <Route path="activity" element={<ActivityHistory />} />
            </Route>

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
