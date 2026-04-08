import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Outlet,Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import AuthGuard from "@app/providers/AuthGuard";
import ErrorBoundary from "@app/providers/ErrorBoundary";
import { QUERY_CONFIG } from "@shared/lib/constants";
import { Toaster as Sonner } from "@shared/ui/sonner";
import { Toaster } from "@shared/ui/toaster";
import { TooltipProvider } from "@shared/ui/tooltip";
import { AdminLayout } from "@widgets/admin-layout";
import { Layout } from "@widgets/layout";

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
  </div>
);

import AdminLogin from "@pages/AdminLogin";
import Login from "@pages/Login";
import NotFound from "@pages/NotFound";
import ResetPassword from "@pages/ResetPassword";

const Admission = lazy(() => import("@pages/Admission"));
const Applications = lazy(() => import("@pages/Applications"));
const PartnershipApplication = lazy(() => import("@pages/PartnershipApplication"));
const Visa = lazy(() => import("@pages/Visa"));
const CurrencyExchange = lazy(() => import("@pages/CurrencyExchange"));
const Notifications = lazy(() => import("@pages/Notifications"));
const UsefulFiles = lazy(() => import("@pages/UsefulFiles"));
const Dormitory = lazy(() => import("@pages/Dormitory"));
const Transfer = lazy(() => import("@pages/Transfer"));
const Profile = lazy(() => import("@pages/Profile"));

const AdminDashboard = lazy(() => import("@pages/admin/Dashboard"));
const AdminStudents = lazy(() => import("@pages/admin/Students"));
const Admins = lazy(() => import("@pages/admin/Admins"));
const Universities = lazy(() => import("@pages/admin/Universities"));
const UniversityImport = lazy(() => import("@pages/admin/UniversityImport"));
const AdminApplications = lazy(() => import("@pages/admin/AdminApplications"));
const AdminDormitories = lazy(() => import("@pages/admin/AdminDormitories"));
const AdminTransfers = lazy(() => import("@pages/admin/AdminTransfers"));
const AdminReferrals = lazy(() => import("@pages/admin/AdminReferrals"));
const VisaManagement = lazy(() => import("@pages/admin/VisaManagement"));
const FilesManagement = lazy(() => import("@pages/admin/FilesManagement"));
const CurrencyManagement = lazy(() => import("@pages/admin/CurrencyManagement"));
const ActivityHistory = lazy(() => import("@pages/admin/ActivityHistory"));
const AdmissionManagement = lazy(() => import("@pages/admin/AdmissionManagement"));

const prefetchStudentPages = () => {

  import("@pages/Admission");
  import("@pages/Profile");
  import("@pages/Notifications");
  import("@pages/Visa");
  import("@pages/UsefulFiles");
  import("@pages/CurrencyExchange");
  import("@pages/PartnershipApplication");
  import("@pages/Dormitory");
  import("@pages/Transfer");
};

const prefetchAdminPages = () => {

  import("@pages/admin/Students");
  import("@pages/admin/Admins");
  import("@pages/admin/Universities");
  import("@pages/admin/UniversityImport");
  import("@pages/admin/AdminApplications");
  import("@pages/admin/AdminDormitories");
  import("@pages/admin/AdminTransfers");
  import("@pages/admin/AdminReferrals");
  import("@pages/admin/VisaManagement");
  import("@pages/admin/FilesManagement");
  import("@pages/admin/CurrencyManagement");
  import("@pages/admin/ActivityHistory");
  import("@pages/admin/AdmissionManagement");
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {

      staleTime: QUERY_CONFIG.STALE_TIME,

      gcTime: QUERY_CONFIG.CACHE_TIME,

      refetchOnWindowFocus: false,

      retry: 1,

      retryOnMount: false,
    },
    mutations: {

      retry: 1,
    },
  },
});

const StudentLayout = () => {
  useEffect(() => {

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

const AdminLayoutWrapper = () => {
  useEffect(() => {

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

const AdminStudentViewWrapper = () => {
  useEffect(() => {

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
            <Route path="/login" element={<Login />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route element={<StudentLayout />}>
              <Route path="/" element={<Applications />} />
              <Route path="/admission" element={<Admission />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/visa" element={<Visa />} />
              <Route path="/files" element={<UsefulFiles />} />
              <Route path="/exchange" element={<CurrencyExchange />} />
              <Route path="/partner" element={<PartnershipApplication />} />
              <Route path="/dormitory" element={<Dormitory />} />
              <Route path="/transfer" element={<Transfer />} />
            </Route>

            <Route path="/admin/students/:studentId" element={<AdminStudentViewWrapper />}>
              <Route index element={<Applications />} />
              <Route path="admission" element={<Admission />} />
              <Route path="profile" element={<Profile />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="visa" element={<Visa />} />
              <Route path="files" element={<UsefulFiles />} />
              <Route path="exchange" element={<CurrencyExchange />} />
              <Route path="dormitory" element={<Dormitory />} />
              <Route path="transfer" element={<Transfer />} />
              <Route path="partner" element={<PartnershipApplication />} />
            </Route>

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
              <Route path="admission" element={<AdmissionManagement />} />
              <Route path="notifications" element={<Notifications />} />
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
