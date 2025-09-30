import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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
import AdminDashboard from "./pages/admin/Dashboard";
import AdminStudents from "./pages/admin/Students";
import Universities from "./pages/admin/Universities";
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
          {/* Student Portal */}
          <Route path="/" element={<Index />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/applications" element={<Applications />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/visa" element={<Visa />} />
          <Route path="/files" element={<UsefulFiles />} />
          <Route path="/exchange" element={<CurrencyExchange />} />
          <Route path="/partner" element={<PartnershipApplication />} />
          
          {/* Authentication */}
          <Route path="/login" element={<Login />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          
          {/* Admin Panel */}
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/students" element={<AdminStudents />} />
          <Route path="/admin/universities" element={<Universities />} />
          <Route path="/admin/applications" element={<AdminApplications />} />
          <Route path="/admin/visa" element={<VisaManagement />} />
          <Route path="/admin/files" element={<FilesManagement />} />
          <Route path="/admin/currency" element={<CurrencyManagement />} />
          
          {/* Optional Pages (shown when enabled) */}
          <Route path="/dormitory" element={<Dormitory />} />
          <Route path="/transfer" element={<Transfer />} />
          
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
