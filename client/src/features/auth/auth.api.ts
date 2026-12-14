import api from "../../api/axios";
import type { LoginCredentials, LoginResponse } from "./auth.types";

export async function login(
  credentials: LoginCredentials,
): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>("/auth/login", credentials);

  return data;
}
