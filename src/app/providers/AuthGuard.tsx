import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "@entities/session";

interface AuthGuardProps {
  children: ReactNode;
  requiredRole?: "student" | "admin";
}

export default function AuthGuard({ children, requiredRole = "student" }: AuthGuardProps) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  const isAdminViewingStudent = location.pathname.startsWith('/admin/students/') &&
                                 location.pathname.split('/').length > 3;

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Загрузка...</div>;
  }

  if (!user) {
    return <Navigate to={requiredRole === "admin" ? "/admin/login" : "/login"} replace />;
  }

  if (requiredRole === "admin" && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole === "student" && isAdmin && !isAdminViewingStudent) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
}
