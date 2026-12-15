import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { logout } from "./auth.api";
import { useAuth } from "./auth.context";

export function LogoutButton() {
  const { clearAuth } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const logoutMutation = useMutation({
    mutationFn: logout,

    onSuccess: () => {
      clearAuth();
      navigate({ to: "/login" });
    },

    onError: () => {
      setError("Logout failed. Please try again.");
    },
  });

  function handleLogout() {
    setError("");
    logoutMutation.mutate();
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleLogout}
        disabled={logoutMutation.isPending}
        className="rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
      >
        {logoutMutation.isPending ? "Logging out..." : "Logout"}
      </button>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
