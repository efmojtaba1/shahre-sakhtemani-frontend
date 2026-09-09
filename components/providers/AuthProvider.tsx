"use client";

/**
 * AuthProvider — نسخه CITY (سبک) با همان اینترفیس کافیشاپ:
 * user / loading / refresh / logout — بک‌اند: /backend/user/profile + /auth/logout.
 */
import {
  createContext,
  useCallback,
  useContext,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, getToken, setToken } from "@/lib/api/client";

export interface AuthUser {
  id?: number;
  name?: string;
  family?: string;
  mobile?: string;
  phone?: string;
  email?: string;
  roles?: { name?: string }[];
  [k: string]: unknown;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();

  const refresh = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: ["admin-guard-me"] });
  }, [qc]);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* ignore */
    }
    setToken(null);
    qc.clear();
  }, [qc]);

  // user از کش guard query خوانده می‌شود (layout گارد قبلاً fetch کرده)
  const cached = qc.getQueryData<AuthUser>(["admin-guard-me"]) ?? null;

  return (
    <AuthContext.Provider
      value={{ user: getToken() ? cached : null, loading: false, refresh, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
