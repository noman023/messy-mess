import { createFileRoute } from "@tanstack/react-router";

import { AuthGuard } from "../features/auth/auth-guard";
import { useAuth } from "../features/auth/auth.context";

import { LogoutButton } from "../features/auth/logout-button";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const { user } = useAuth();

  return (
    <AuthGuard>
      <div className="p-6">
        <h1 className="text-2xl font-bold">Welcome, {user?.name}!</h1>
        <p>Your Messy Mess dashboard.</p>
      </div>

      <LogoutButton />
    </AuthGuard>
  );
}
