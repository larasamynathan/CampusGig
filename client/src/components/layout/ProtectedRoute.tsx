import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { PageLoader } from "../ui/Spinner";
import type { UserRole } from "../../types";

export function ProtectedRoute({
  children,
  role,
}: {
  children: ReactNode;
  role?: UserRole;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (role && user.role !== role) {
    const dash =
      user.role === "admin"
        ? "/admin"
        : user.role === "student"
        ? "/student"
        : "/client";
    return <Navigate to={dash} replace />;
  }

  return <>{children}</>;
}
