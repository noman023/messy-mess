import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { logout } from "./auth.api";
import { useAuth } from "./auth.context";

export function LogoutButton() {
  const { clearAuth } = useAuth();
  const navigate = useNavigate();

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSettled: () => {
      clearAuth();
      navigate({ to: "/login" });
    },
  });

  return (
    <button
      type="button"
      onClick={() => logoutMutation.mutate()}
      disabled={logoutMutation.isPending}
      className="rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
    >
      {logoutMutation.isPending ? "Logging out..." : "Logout"}
    </button>
  );
}
