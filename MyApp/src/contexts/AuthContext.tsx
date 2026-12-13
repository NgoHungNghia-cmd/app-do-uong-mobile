import React, { createContext, useContext, useState } from 'react';
import { API_BASE_URL } from '../constants/api';

export interface AuthUser {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role?: 'customer' | 'admin';
  address?: string;
  token: string;
}

interface AuthContextType {
  user: AuthUser | null;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, address?: string) => Promise<void>;
  updateAddress: (address: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  setUser: () => {},
  login: async () => {},
  register: async () => {},
  updateAddress: () => {},
  logout: () => {},
});

function normalizeAuthData(raw: any, fallbackEmail = '', fallbackName = ''): AuthUser {
  const base = raw?.data?.user || raw?.user || raw?.data || raw || {};
  const token =
    raw?.data?.token ||
    raw?.token ||
    raw?.accessToken ||
    base?.token ||
    `matmo_${Date.now()}`;

  return {
    ...base,
    name: base?.name || fallbackName || fallbackEmail || 'Thành viên Mát Mơ',
    email: base?.email || fallbackEmail,
    token,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  const login = async (email: string, password: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Đăng nhập thất bại');
    setUser(normalizeAuthData(data, email));
  };

  const register = async (name: string, email: string, password: string, address = '') => {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, address }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Đăng ký thất bại');
    const normalized = normalizeAuthData(data, email, name);
    setUser(address ? { ...normalized, address } : normalized);
  };

  const updateAddress = (address: string) => {
    setUser((prev) => (prev ? { ...prev, address } : prev));
  };

  const logout = () => setUser(null);

  return (
    <AuthContext.Provider value={{ user, setUser, login, register, updateAddress, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);