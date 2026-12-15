import type { ReactNode } from "react";
import { Navigate } from "@tanstack/react-router";

import { useAuth } from "./auth.context";

type AuthGuardProps = {
  children: ReactNode;
  allowedRoles?: ("admin" | "member")[];
};

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <h1 className="text-xl font-semibold">403 - Access Denied</h1>
      </div>
    );
  }

  return <>{children}</>;
}
