"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { apiRequest, ApiError, setCsrfToken } from "@/lib/api";
import type { User } from "@/types";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const data = await apiRequest<{
        success: boolean;
        user: User;
        csrfToken?: string;
      }>("/api/auth/me");
      if (data.csrfToken) setCsrfToken(data.csrfToken);
      setUser(data.user);
      return data.user;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null);
        return null;
      }
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadSession = async () => {
      try {
        const data = await apiRequest<{
          success: boolean;
          user: User;
          csrfToken?: string;
        }>("/api/auth/me");
        if (!active) return;
        if (data.csrfToken) setCsrfToken(data.csrfToken);
        setUser(data.user);
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          setUser(null);
        } else {
          setUser(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void loadSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const data = await apiRequest<{
      success: boolean;
      user: User;
      csrfToken?: string;
    }>("/api/auth/login", {
      method: "POST",
      body: { email, password },
    });
    if (data.csrfToken) setCsrfToken(data.csrfToken);
    setUser(data.user);
    return data.user;
  }, []);

  const signup = useCallback(
    async (name: string, email: string, password: string): Promise<User> => {
      const data = await apiRequest<{
        success: boolean;
        user: User;
      }>("/api/auth/signup", {
        method: "POST",
        body: { name, email, password },
      });
      return data.user;
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local auth state even if network call fails
    } finally {
      setCsrfToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        signup,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
