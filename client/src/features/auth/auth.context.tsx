import { createContext, useContext, useState, type ReactNode } from "react";

import type { LoginResponse, User } from "./auth.types";

type AuthContextType = {
  user: User | null;
  accessToken: string | null;
  setAuth: (data: LoginResponse) => void;
  clearAuth: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  function setAuth(data: LoginResponse) {
    setUser(data.user);
    setAccessToken(data.accessToken);
  }

  function clearAuth() {
    setUser(null);
    setAccessToken(null);
  }

  return (
    <AuthContext.Provider value={{ user, accessToken, setAuth, clearAuth }}>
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
