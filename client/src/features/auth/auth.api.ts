import api from "../../api/axios";

import type {
  LoginCredentials,
  LoginResponse,
  RefreshResponse,
  User,
} from "./auth.types";

export async function login(
  credentials: LoginCredentials,
): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>("/auth/login", credentials);

  return data;
}

// Share an in-progress refresh request.
let refreshPromise: Promise<string> | null = null;

export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = api
      .post<RefreshResponse>("/auth/refresh")
      .then(({ data }) => data.accessToken)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export async function getCurrentUser(accessToken: string): Promise<User> {
  const { data } = await api.get<User>("/auth/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return data;
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}
