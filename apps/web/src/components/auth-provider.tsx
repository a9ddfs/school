"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, AuthResponse, AuthUser } from "../lib/api";

interface AuthContextValue {
  accessToken: string | null;
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  login(identifier: string, password: string): Promise<void>;
  register(input: {
    username: string;
    password: string;
    displayName: string;
    email?: string;
  }): Promise<void>;
  logout(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    apiRequest<AuthResponse>("/auth/refresh", { method: "POST" })
      .then((response) => {
        if (!mounted) return;
        setAccessToken(response.accessToken);
        setUser(response.user);
      })
      .catch(() => undefined)
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      accessToken,
      user,
      loading,
      error,
      async login(identifier, password) {
        setLoading(true);
        setError(null);
        try {
          const response = await apiRequest<AuthResponse>("/auth/login", {
            method: "POST",
            body: JSON.stringify({ identifier, password }),
          });
          setAccessToken(response.accessToken);
          setUser(response.user);
        } catch (requestError) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "تعذر تسجيل الدخول",
          );
          throw requestError;
        } finally {
          setLoading(false);
        }
      },
      async register(input) {
        setLoading(true);
        setError(null);
        try {
          const response = await apiRequest<AuthResponse>("/auth/register", {
            method: "POST",
            body: JSON.stringify(input),
          });
          setAccessToken(response.accessToken);
          setUser(response.user);
        } catch (requestError) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "تعذر إنشاء الحساب",
          );
          throw requestError;
        } finally {
          setLoading(false);
        }
      },
      async logout() {
        if (accessToken) {
          await apiRequest("/auth/logout", {
            method: "POST",
            accessToken,
          }).catch(() => undefined);
        }
        setAccessToken(null);
        setUser(null);
      },
    }),
    [accessToken, error, loading, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
