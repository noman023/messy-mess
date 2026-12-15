import {
  createContext,
  useCallback,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";

import { updateAccessToken, subscribeToAccessToken } from "./auth-token";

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

  const setAuth = useCallback((data: LoginResponse) => {
    setUser(data.user);
    setAccessToken(data.accessToken);
    updateAccessToken(data.accessToken);
  }, []);

  const setSession = useCallback((user: User, token: string) => {
    setUser(user);
    setAccessToken(token);
    updateAccessToken(token);
  }, []);

  const clearAuth = useCallback(() => {
    setUser(null);
    setAccessToken(null);
    updateAccessToken(null);
  }, []);

  useEffect(() => {
    return subscribeToAccessToken((token) => {
      setAccessToken(token);

      if (!token) {
        setUser(null);
      }
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        loading,
        setAuth,
        setSession,
        clearAuth,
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
