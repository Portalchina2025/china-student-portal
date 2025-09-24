import { ReactNode } from "react";
import { Navigate } from "react-router-dom";

interface AuthGuardProps {
  children: ReactNode;
  requiredRole?: "student" | "admin";
}

export default function AuthGuard({ children, requiredRole = "student" }: AuthGuardProps) {
  // TODO: Implement Supabase auth check
  const isAuthenticated = false; // Replace with actual auth state
  const userRole = "student" as "student" | "admin" | null; // Replace with actual user role from Supabase

  if (!isAuthenticated) {
    return <Navigate to={requiredRole === "admin" ? "/admin/login" : "/login"} replace />;
  }

  if (requiredRole && userRole && userRole !== requiredRole) {
    return <Navigate to={userRole === "admin" ? "/admin" : "/"} replace />;
  }

  return <>{children}</>;
}