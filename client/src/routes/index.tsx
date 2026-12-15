import { createFileRoute } from "@tanstack/react-router";

import { AppLayout } from "../components/layout/app-layout";
import { useAuth } from "../features/auth/auth.context";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const { user } = useAuth();

  return (
    <AppLayout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome, {user?.name}!
        </h1>
        <p className="mt-1 text-slate-500">Here's your mess overview.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-800">Dashboard</h2>
        <p className="mt-2 text-sm text-slate-500">
          Your monthly mess information will appear here.
        </p>
      </section>
    </AppLayout>
  );
}
