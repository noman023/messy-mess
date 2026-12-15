import type { AxiosError, InternalAxiosRequestConfig } from "axios";

import api from "../../api/axios";
import { getAccessToken, updateAccessToken } from "./auth-token";
import { refreshAccessToken } from "./auth.api";

declare module "axios" {
  interface InternalAxiosRequestConfig {
    _retry?: boolean;
  }
}

export function setupAuthInterceptors() {
  const requestInterceptor = api.interceptors.request.use((config) => {
    const token = getAccessToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });

  const responseInterceptor = api.interceptors.response.use(
    (response) => response,

    async (error: AxiosError) => {
      const originalRequest = error.config as
        InternalAxiosRequestConfig | undefined;

      if (error.response?.status !== 401 || !originalRequest) {
        return Promise.reject(error);
      }

      const url = originalRequest.url ?? "";

      // Don't try refreshing when login/logout or refresh itself fails.
      if (
        url.includes("/auth/login") ||
        url.includes("/auth/refresh") ||
        url.includes("/auth/logout")
      ) {
        return Promise.reject(error);
      }

      // Don't retry the same request more than once.
      if (originalRequest._retry) {
        updateAccessToken(null);
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      try {
        const newToken = await refreshAccessToken();

        updateAccessToken(newToken);

        originalRequest.headers.Authorization = `Bearer ${newToken}`;

        return api(originalRequest);
      } catch (refreshError) {
        updateAccessToken(null);
        return Promise.reject(refreshError);
      }
    },
  );

  // Remove interceptors when the component unmounts.
  return () => {
    api.interceptors.request.eject(requestInterceptor);
    api.interceptors.response.eject(responseInterceptor);
  };
}
