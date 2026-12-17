import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

import { AuthGuard } from "../../features/auth/auth-guard";
import { useAuth } from "../../features/auth/auth.context";
import { LogoutButton } from "../../features/auth/logout-button";

type AppLayoutProps = {
  children: ReactNode;
  title?: string;
};

const navigation = [
  { label: "Dashboard", to: "/" as const },
  { label: "Months", to: "/months" as const },
  { label: "Members", to: "/members" as const },
  { label: "Bazar Routine", to: "/bazar" as const },
  { label: "Meals", to: "/meals" as const },
  { label: "Bazar Expenses", to: "/expenses" as const },
  { label: "Accounts", comingSoon: true },
];

export function AppLayout({ children, title = "Dashboard" }: AppLayoutProps) {
  const { user } = useAuth();

  return (
    <AuthGuard>
      <div className="min-h-screen bg-slate-100 text-slate-800 md:flex">
        {/* Sidebar */}
        <aside className="w-full shrink-0 bg-slate-900 text-white md:min-h-screen md:w-64">
          <div className="border-b border-slate-700 px-6 py-5">
            <h1 className="text-xl font-bold tracking-wide">Messy Mess</h1>
            <p className="mt-1 text-xs text-slate-400">
              Mess management system
            </p>
          </div>

          <nav className="flex gap-1 overflow-x-auto p-3 md:flex-col">
            {navigation.map((item) =>
              item.to ? (
                <Link
                  key={item.label}
                  to={item.to}
                  activeOptions={{ exact: true }}
                  activeProps={{
                    className: "bg-blue-600 text-white",
                  }}
                  inactiveProps={{
                    className: "hover:bg-slate-800 hover:text-white",
                  }}
                  className="shrink-0 rounded-lg px-4 py-3 text-sm font-medium text-slate-300 transition "
                >
                  {item.label}
                </Link>
              ) : (
                <div
                  key={item.label}
                  className="flex shrink-0 items-center justify-between rounded-lg px-4 py-3 text-sm text-slate-500"
                >
                  <span>{item.label}</span>
                  <span className="text-xs">Soon</span>
                </div>
              ),
            )}
          </nav>
        </aside>

        {/* Main area */}
        <div className="min-w-0 flex-1">
          <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 md:px-8">
            <div>
              <h2 className="font-semibold text-slate-800">{title}</h2>
              <p className="text-sm text-slate-500">
                Welcome back, {user?.name}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-slate-600 sm:inline">
                {user?.role === "admin" ? "Admin" : "Member"}
              </span>
              <LogoutButton />
            </div>
          </header>

          <main className="p-5 md:p-8">{children}</main>
        </div>
      </div>
    </AuthGuard>
  );
}
