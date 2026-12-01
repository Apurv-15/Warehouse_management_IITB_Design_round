import React, { createContext, useContext, useEffect, useState } from "react";
import {
  apiFetch,
  clearTokens,
  getAccessToken,
  resetWarehouseCache,
  setTokens,
  User,
} from "../api/client";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiFetch<User>("/api/auth/me/")
      .then((u) => setUser(u))
      .catch(() => {
        clearTokens();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (username: string, password: string) => {
    const data = await apiFetch<{ access: string; refresh: string; user: User }>(
      "/api/auth/login/",
      {
        method: "POST",
        body: JSON.stringify({ username, password }),
      }
    );
    setTokens(data.access, data.refresh);
    resetWarehouseCache();
    setUser(data.user);
  };

  const logout = () => {
    clearTokens();
    resetWarehouseCache();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
