import React, { createContext, useContext, useState, useEffect } from 'react';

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

  useEffect(() => {
    const savedUser = localStorage.getItem('trustserve_user');
    if (savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        setUser(userData);
        setIsAuthenticated(true);
      } catch (error) {
        console.error('Error parsing saved user:', error);
        localStorage.removeItem('trustserve_user');
      }
    }
  }, []);

  const login = async (email: string, password: string, role?: string): Promise<boolean> => {
    try {
      // Check existing users from localStorage
      const users = JSON.parse(localStorage.getItem('trustserve_users') || '[]');
      const foundUser = users.find((u: User) => u.email === email);
      
      if (foundUser && foundUser.passwordHash) {
        if (verifyPassword(password, foundUser.passwordHash)) {
          const { passwordHash, ...userWithoutPassword } = foundUser;
          setUser(userWithoutPassword);
          setIsAuthenticated(true);
          localStorage.setItem('trustserve_user', JSON.stringify(userWithoutPassword));
          return true;
        }
      }

      // Demo users for testing (with proper password hashing)
      const demoUsers = [
        { 
          id: '1', 
          name: 'John Doe', 
          email: 'customer@test.com', 
          role: 'customer', 
          phone: '9876543210', 
          passwordHash: hashPassword('123456')
        },
        { 
          id: '2', 
          name: 'Mike Smith', 
          email: 'tech@test.com', 
          role: 'technician', 
          skills: ['electrician'], 
          rating: 4.5, 
          verified: true,
          passwordHash: hashPassword('123456')
        },
        {
          id: 'admin-001',
          name: 'Admin User',
          email: 'gobideshivenkatesh004@gmail.com',
          role: 'admin',
          passwordHash: hashPassword('IBM@2025')
        }
      ];

      const demoUser = demoUsers.find(u => u.email === email);
      if (demoUser && verifyPassword(password, demoUser.passwordHash)) {
        const { passwordHash, ...userWithoutPassword } = demoUser;
        setUser(userWithoutPassword);
        setIsAuthenticated(true);
        localStorage.setItem('trustserve_user', JSON.stringify(userWithoutPassword));
        return true;
      }

      return false;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const register = async (userData: Partial<User>, password: string): Promise<boolean> => {
    try {
      const users = JSON.parse(localStorage.getItem('trustserve_users') || '[]');
      
      // Check if user already exists
      const existingUser = users.find((u: User) => u.email === userData.email);
      if (existingUser) {
        return false;
      }

      const newUser: User = {
        id: Date.now().toString(),
        name: userData.name || '',
        email: userData.email || '',
        role: userData.role || 'customer',
        phone: userData.phone,
        skills: userData.skills,
        rating: userData.role === 'technician' ? 0 : undefined,
        verified: userData.role === 'technician' ? false : undefined,
        passwordHash: hashPassword(password)
      };

      users.push(newUser);
      localStorage.setItem('trustserve_users', JSON.stringify(users));
      
      const { passwordHash, ...userWithoutPassword } = newUser;
      setUser(userWithoutPassword);
      setIsAuthenticated(true);
      localStorage.setItem('trustserve_user', JSON.stringify(userWithoutPassword));
      
      return true;
    } catch (error) {
      console.error('Registration error:', error);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem('trustserve_user');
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
    <AuthContext.Provider value={{ user, isAuthenticated, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};