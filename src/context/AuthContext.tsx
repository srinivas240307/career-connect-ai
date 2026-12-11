import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import type { PublicUser, UserRole } from '../types/index';

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  setUser: React.Dispatch<React.SetStateAction<PublicUser | null>>;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<PublicUser>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    role: UserRole;
    companyName?: string;
    location?: string;
  }) => Promise<PublicUser>;
  logout: () => Promise<void>;
  toggleSaveJob: (jobId: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api.getMe();
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      confirmPassword: string;
      role: UserRole;
      companyName?: string;
      location?: string;
    }) => {
      const res = await api.register(payload);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
  }, []);

  const toggleSaveJob = useCallback(async (jobId: string) => {
    const res = await api.toggleSaveJob(jobId);
    setUser((prev) => (prev ? { ...prev, savedJobIds: res.savedJobIds } : prev));
    return res.saved;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        setUser,
        refreshUser,
        login,
        register,
        logout,
        toggleSaveJob,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
