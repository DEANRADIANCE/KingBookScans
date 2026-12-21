import React, { createContext, useContext, useEffect, useState } from "react";
import { AUTH_TOKEN_KEY, kingbookApi } from "../services/api";
import type { AuthUser } from "../types/kingbook";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isSuperAdmin: boolean;
  isAuthor: boolean;
  canUpload: boolean;
  canHighlight: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: "author" | "pembaca";
  }) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }

    kingbookApi
      .me()
      .then((res) => setUser(res.user))
      .catch(() => {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await kingbookApi.login(email, password);
    localStorage.setItem(AUTH_TOKEN_KEY, res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    role: "author" | "pembaca";
  }) => {
    const res = await kingbookApi.register(payload);
    localStorage.setItem(AUTH_TOKEN_KEY, res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setUser(null);
  };

  const isSuperAdmin = user?.role === "super_admin";
  const isAuthor = user?.role === "author";
  const canUpload = isSuperAdmin || isAuthor;
  const canHighlight = isSuperAdmin || isAuthor;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isSuperAdmin,
        isAuthor,
        canUpload,
        canHighlight,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
