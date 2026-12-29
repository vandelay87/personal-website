import {
  authResultSchema,
  authTokensSchema,
  refreshedTokensSchema,
  type AuthResult,
  type AuthTokens,
  type RefreshedTokens,
} from "@models/auth";

import { readJson } from "./readJson";

const API_BASE = import.meta.env.VITE_API_BASE ?? "https://api.akli.dev";

export const login = async (email: string, password: string): Promise<AuthResult> => {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return readJson(response, authResultSchema);
};

export const completeNewPassword = async (
  email: string,
  session: string,
  newPassword: string,
): Promise<AuthTokens> => {
  const response = await fetch(`${API_BASE}/auth/confirm-new-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, session, newPassword }),
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return readJson(response, authTokensSchema);
};

export const refreshSession = async (refreshToken: string): Promise<RefreshedTokens> => {
  const response = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return readJson(response, refreshedTokensSchema);
};

export const getCurrentSession = (): {
  accessToken: string;
  refreshToken: string;
  idToken: string;
} | null => {
  if (typeof window === "undefined") return null;
  const accessToken = localStorage.getItem("accessToken");
  const refreshToken = localStorage.getItem("refreshToken");
  const idToken = localStorage.getItem("idToken");

  if (!accessToken || !refreshToken || !idToken) {
    return null;
  }

  return { accessToken, refreshToken, idToken };
};

export const logout = (): void => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("idToken");
};

export const isSessionError = (err: unknown): boolean => {
  const message = err instanceof Error ? err.message : "";
  return /session expired|no session|401/i.test(message);
};

export const handleSessionError = (
  err: unknown,
  onLogout: () => void,
  navigate: (path: string) => void | Promise<void>,
): boolean => {
  if (!isSessionError(err)) return false;
  onLogout();
  void navigate("/admin/login");
  return true;
};

// Wraps a Suspense resource fetch so a session error redirects (via
// handleSessionError) instead of surfacing to the nearest ErrorBoundary —
// returns a promise that never resolves in that case, so Suspense just
// keeps its loading state up until the redirect unmounts the tree.
export const withSessionRecovery = async <T>(
  fetchFn: (token: string) => Promise<T>,
  getAccessToken: () => Promise<string>,
  onLogout: () => void,
  navigate: (path: string) => void | Promise<void>,
): Promise<T> => {
  try {
    const token = await getAccessToken();
    return await fetchFn(token);
  } catch (err) {
    if (handleSessionError(err, onLogout, navigate)) {
      return new Promise<never>(() => {});
    }
    throw err;
  }
};

export const isNotFoundError = (err: unknown): boolean => {
  const message = err instanceof Error ? err.message : "";
  return /\b404\b/.test(message);
};
