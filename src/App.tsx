import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AuthGuard from "./components/AuthGuard";
import Index from "./pages/Index";
import Applications from "./pages/Applications";
import PartnershipApplication from "./pages/PartnershipApplication";
import Visa from "./pages/Visa";
import CurrencyExchange from "./pages/CurrencyExchange";
import Notifications from "./pages/Notifications";
import UsefulFiles from "./pages/UsefulFiles";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import AdminLogin from "./pages/AdminLogin";
import CreateFirstAdmin from "./pages/CreateFirstAdmin";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminStudents from "./pages/admin/Students";
import StudentView from "./pages/admin/StudentView";
import StudentApplications from "./pages/admin/StudentApplications";
import StudentNotifications from "./pages/admin/StudentNotifications";
import StudentVisa from "./pages/admin/StudentVisa";
import StudentFiles from "./pages/admin/StudentFiles";
import StudentExchange from "./pages/admin/StudentExchange";
import StudentDormitory from "./pages/admin/StudentDormitory";
import StudentTransfer from "./pages/admin/StudentTransfer";
import StudentPartner from "./pages/admin/StudentPartner";
import Admins from "./pages/admin/Admins";
import Universities from "./pages/admin/Universities";
import UniversityImport from "./pages/admin/UniversityImport";
import AdminApplications from "./pages/admin/AdminApplications";
import VisaManagement from "./pages/admin/VisaManagement";
import FilesManagement from "./pages/admin/FilesManagement";
import CurrencyManagement from "./pages/admin/CurrencyManagement";
import Dormitory from "./pages/Dormitory";
import Transfer from "./pages/Transfer";
import Profile from "./pages/Profile";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Authentication */}
          <Route path="/login" element={<Login />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          {/* <Route path="/create-first-admin" element={<CreateFirstAdmin />} /> */}

          {/* Student Portal - Protected */}
          <Route path="/" element={<AuthGuard><Applications /></AuthGuard>} />
          <Route path="/profile" element={<AuthGuard><Profile /></AuthGuard>} />
          <Route path="/applications" element={<AuthGuard><Applications /></AuthGuard>} />
          <Route path="/notifications" element={<AuthGuard><Notifications /></AuthGuard>} />
          <Route path="/visa" element={<AuthGuard><Visa /></AuthGuard>} />
          <Route path="/files" element={<AuthGuard><UsefulFiles /></AuthGuard>} />
          <Route path="/exchange" element={<AuthGuard><CurrencyExchange /></AuthGuard>} />
          <Route path="/partner" element={<AuthGuard><PartnershipApplication /></AuthGuard>} />
          <Route path="/dormitory" element={<AuthGuard><Dormitory /></AuthGuard>} />
          <Route path="/transfer" element={<AuthGuard><Transfer /></AuthGuard>} />
          
          {/* Admin Panel - Protected */}
          <Route path="/admin" element={<AuthGuard requiredRole="admin"><AdminDashboard /></AuthGuard>} />
          <Route path="/admin/students" element={<AuthGuard requiredRole="admin"><AdminStudents /></AuthGuard>} />
          <Route path="/admin/students/:studentId/profile" element={<AuthGuard requiredRole="admin"><StudentView /></AuthGuard>} />
          <Route path="/admin/students/:studentId/applications" element={<AuthGuard requiredRole="admin"><StudentApplications /></AuthGuard>} />
          <Route path="/admin/students/:studentId/notifications" element={<AuthGuard requiredRole="admin"><StudentNotifications /></AuthGuard>} />
          <Route path="/admin/students/:studentId/visa" element={<AuthGuard requiredRole="admin"><StudentVisa /></AuthGuard>} />
          <Route path="/admin/students/:studentId/files" element={<AuthGuard requiredRole="admin"><StudentFiles /></AuthGuard>} />
          <Route path="/admin/students/:studentId/exchange" element={<AuthGuard requiredRole="admin"><StudentExchange /></AuthGuard>} />
          <Route path="/admin/students/:studentId/dormitory" element={<AuthGuard requiredRole="admin"><StudentDormitory /></AuthGuard>} />
          <Route path="/admin/students/:studentId/transfer" element={<AuthGuard requiredRole="admin"><StudentTransfer /></AuthGuard>} />
          <Route path="/admin/students/:studentId/partner" element={<AuthGuard requiredRole="admin"><StudentPartner /></AuthGuard>} />
          <Route path="/admin/students/:studentId" element={<AuthGuard requiredRole="admin"><StudentApplications /></AuthGuard>} />
          <Route path="/admin/admins" element={<AuthGuard requiredRole="admin"><Admins /></AuthGuard>} />
          <Route path="/admin/universities" element={<AuthGuard requiredRole="admin"><Universities /></AuthGuard>} />
          <Route path="/admin/universities/import" element={<AuthGuard requiredRole="admin"><UniversityImport /></AuthGuard>} />
          <Route path="/admin/applications" element={<AuthGuard requiredRole="admin"><AdminApplications /></AuthGuard>} />
          <Route path="/admin/visa" element={<AuthGuard requiredRole="admin"><VisaManagement /></AuthGuard>} />
          <Route path="/admin/files" element={<AuthGuard requiredRole="admin"><FilesManagement /></AuthGuard>} />
          <Route path="/admin/currency" element={<AuthGuard requiredRole="admin"><CurrencyManagement /></AuthGuard>} />
          
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
