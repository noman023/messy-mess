import { useEffect } from "react";
import { RouterProvider } from "@tanstack/react-router";

import { router } from "./router";
import { useAuth } from "./features/auth/auth.context";
import { useRestoreSession } from "./features/auth/use-restore-session";
import { setupAuthInterceptors } from "./features/auth/auth-interceptors";

function App() {
  useEffect(() => {
    return setupAuthInterceptors();
  }, []);

  useRestoreSession();

  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Checking your session...</p>
      </div>
    );
  }

  return <RouterProvider router={router} />;
}

export default App;
