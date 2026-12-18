import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import api from "../services/api";
import type { User } from "../types";

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: "student" | "client";
}

interface RegisterResult {
  user: User;
  requiresVerification: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<RegisterResult>;
  verifyOTP: (email: string, otp: string) => Promise<User>;
  resendOTP: (email: string) => Promise<string>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<User>) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("cg_token");
    const saved = localStorage.getItem("cg_user");
    if (token && saved) {
      try {
        setUser(JSON.parse(saved) as User);
      } catch {
        localStorage.removeItem("cg_user");
      }
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post<ApiResponse<{ token: string; user: User }>>(
      "/auth/login",
      { email, password }
    );
    const { token, user: loggedInUser } = data.data;
    localStorage.setItem("cg_token", token);
    localStorage.setItem("cg_user", JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const { data } = await api.post<ApiResponse<RegisterResult>>(
      "/auth/register",
      payload
    );
    return data.data;
  }, []);

  const verifyOTP = useCallback(async (email: string, otp: string) => {
    const { data } = await api.post<ApiResponse<{ token: string; user: User }>>(
      "/auth/verify-otp",
      { email, otp }
    );
    const { token, user: verifiedUser } = data.data;
    localStorage.setItem("cg_token", token);
    localStorage.setItem("cg_user", JSON.stringify(verifiedUser));
    setUser(verifiedUser);
    return verifiedUser;
  }, []);

  const resendOTP = useCallback(async (email: string) => {
    const { data } = await api.post<ApiResponse<null>>("/auth/resend-otp", {
      email,
    });
    return data.message;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Clear local session even if token already expired
    } finally {
      localStorage.removeItem("cg_token");
      localStorage.removeItem("cg_user");
      setUser(null);
    }
  }, []);

  const updateUser = useCallback((updates: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updates };
      localStorage.setItem("cg_user", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get<ApiResponse<{ user: User }>>("/auth/me");
      const freshUser = data.data.user;
      setUser(freshUser);
      localStorage.setItem("cg_user", JSON.stringify(freshUser));
    } catch {
      localStorage.removeItem("cg_token");
      localStorage.removeItem("cg_user");
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        verifyOTP,
        resendOTP,
        logout,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
