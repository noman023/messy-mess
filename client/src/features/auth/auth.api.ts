import api from "../../api/axios";
import type {
  LoginCredentials,
  LoginResponse,
  User,
  RefreshResponse,
} from "./auth.types";

export async function login(
  credentials: LoginCredentials,
): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>("/auth/login", credentials);

  return data;
}

export async function refreshAccessToken(): Promise<string> {
  const { data } = await api.post<RefreshResponse>("/auth/refresh");

  return data.accessToken;
}

export async function getCurrentUser(): Promise<User> {
  const { data } = await api.get<User>("/auth/me");

  return data;
}
