import { useEffect } from "react";

import { useAuth } from "./auth.context";
import { getCurrentUser, refreshAccessToken } from "./auth.api";

export function useRestoreSession() {
  const { setSession, clearAuth, setLoading } = useAuth();

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const accessToken = await refreshAccessToken();
        const user = await getCurrentUser(accessToken);

        if (!cancelled) {
          setSession(user, accessToken);
        }
      } catch {
        if (!cancelled) {
          clearAuth();
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, [setSession, clearAuth, setLoading]);
}
