import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'technician' | 'admin';
  phone?: string;
  address?: string;
  skills?: string[];
  rating?: number;
  verified?: boolean;
  passwordHash?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, role?: string) => Promise<boolean>;
  register: (userData: Partial<User>, password: string) => Promise<boolean>;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Simple password hashing function (in production, use bcrypt)
const hashPassword = (password: string): string => {
  return btoa(password + 'salt'); // Simple encoding for demo
};

const verifyPassword = (password: string, hash: string): boolean => {
  return hashPassword(password) === hash;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('trustserve_user');
    const token = localStorage.getItem('trustserve_token');
    if (savedUser && token) {
      try {
        const userData = JSON.parse(savedUser);
        setUser(userData);
        setIsAuthenticated(true);
      } catch (error) {
        console.error('Error parsing saved user:', error);
        localStorage.removeItem('trustserve_user');
      }
    } else {
      // Ensure we don't consider a stale local-only session authenticated
      setUser(null);
      setIsAuthenticated(false);
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string, role?: string): Promise<boolean> => {
    try {
      const resp = await api.login(email, password);
      if (resp?.token) {
        localStorage.setItem('trustserve_token', resp.token);
        const me = await api.getCurrentUser();
        if (me && me._id) {
          const mappedUser: User = {
            id: me._id,
            name: me.name,
            email: me.email,
            role: me.role,
            phone: me.phone,
            address: me.address,
            skills: me.skills,
            rating: me.rating,
            verified: me.verified
          };
          setUser(mappedUser);
          setIsAuthenticated(true);
          localStorage.setItem('trustserve_user', JSON.stringify(mappedUser));
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const register = async (userData: Partial<User>, password: string): Promise<boolean> => {
    try {
      const resp = await api.register({
        name: userData.name,
        email: userData.email,
        password,
        role: userData.role || 'customer',
        phone: userData.phone,
        address: userData.address,
        skills: userData.skills
      });
      if (resp?.token) {
        localStorage.setItem('trustserve_token', resp.token);
        const me = await api.getCurrentUser();
        if (me && me._id) {
          const mappedUser: User = {
            id: me._id,
            name: me.name,
            email: me.email,
            role: me.role,
            phone: me.phone,
            address: me.address,
            skills: me.skills,
            rating: me.rating,
            verified: me.verified
          };
          setUser(mappedUser);
          setIsAuthenticated(true);
          localStorage.setItem('trustserve_user', JSON.stringify(mappedUser));
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error('Registration error:', error);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem('trustserve_user');
    localStorage.removeItem('trustserve_token');
  };

  const updateUser = (updates: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      localStorage.setItem('trustserve_user', JSON.stringify(updatedUser));
      
      // Update in users array
      const users = JSON.parse(localStorage.getItem('trustserve_users') || '[]');
      const updatedUsers = users.map((u: User) => 
        u.id === user.id ? { ...u, ...updates } : u
      );
      localStorage.setItem('trustserve_users', JSON.stringify(updatedUsers));
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};