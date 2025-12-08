import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@entities/session/model/useAuth";

interface AuthGuardProps {
  children: ReactNode;
  requiredRole?: "student" | "admin";
}

export default function AuthGuard({ children, requiredRole = "student" }: AuthGuardProps) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  // Проверяем, находится ли админ в режиме просмотра ЛК студента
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

  // Админ может просматривать страницы студентов через /admin/students/:id/*
  if (requiredRole === "student" && isAdmin && !isAdminViewingStudent) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
}
