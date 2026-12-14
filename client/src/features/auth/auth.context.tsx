import { createContext, useContext, useState, type ReactNode } from "react";

import type { LoginResponse, User } from "./auth.types";

type AuthContextType = {
  user: User | null;
  accessToken: string | null;
  loading: boolean;
  setAuth: (data: LoginResponse) => void;
  setSession: (user: User, accessToken: string) => void;
  clearAuth: () => void;
  setLoading: (loading: boolean) => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  function setAuth(data: LoginResponse) {
    setUser(data.user);
    setAccessToken(data.accessToken);
  }

  function setSession(user: User, accessToken: string) {
    setUser(user);
    setAccessToken(accessToken);
  }

  function clearAuth() {
    setUser(null);
    setAccessToken(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        loading,
        setAuth,
        clearAuth,
        setSession,
        setLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
