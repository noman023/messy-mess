import { useEffect } from "react";

import { useAuth } from "./auth.context";
import { getCurrentUser, refreshAccessToken } from "./auth.api";

export function useRestoreSession() {
  const { setSession, clearAuth, setLoading } = useAuth();

  useEffect(() => {
    async function restoreSession() {
      try {
        const accessToken = await refreshAccessToken();

        const user = await getCurrentUser();

        setSession(user, accessToken);
      } catch {
        clearAuth();
      } finally {
        setLoading(false);
      }
    }

    restoreSession();
  }, [setSession, clearAuth, setLoading]);
}
