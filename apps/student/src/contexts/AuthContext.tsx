import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { api } from '../api/axios';

export type UserRole = 'STUDENT' | 'ADMIN' | 'SUPER_ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  approvalStatus?: string;
  collegeId?: string;
  collegeName?: string;
  bio?: string;
  avatarUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  personalSiteUrl?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (token: string, userData: User) => void;
  loginWithGoogle: (credential: string) => Promise<{ user: User; isNewUser?: boolean }>;
  logout: () => void;
  setUser: (user: User | null) => void;
}

const TOKEN_KEY = 'mirai_student_token';
const USER_KEY = 'mirai_student_user';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const restoreAuth = async () => {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      const savedUser = localStorage.getItem(USER_KEY);

      if (savedToken && savedUser) {
        try {
          // Check if token is still valid (not expired within the next 60 seconds)
          let isExpired = true;
          try {
            const payloadBase64 = savedToken.split('.')[1];
            // Fix base64 encoding issues with atob
            const base64 = payloadBase64.replace(/-/g, '+').replace(/_/g, '/');
            const payload = JSON.parse(atob(base64));
            isExpired = payload.exp * 1000 < Date.now() + 60000;
          } catch (e) {
            // If parsing fails, assume expired
          }

          api.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
          const parsed = JSON.parse(savedUser) as User;
          setUser(parsed);
          setIsLoading(false);

          if (!isExpired) {
            return; // Token is fully valid, skip the refresh network call completely!
          }

          // Silently refresh if expired or near expiry
          try {
            const { data } = await api.post('/auth/refresh');
            api.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
            localStorage.setItem(TOKEN_KEY, data.accessToken);
            if (data.user) {
              const u = { ...data.user, collegeName: data.college?.name };
              setUser(u);
              localStorage.setItem(USER_KEY, JSON.stringify(u));
            }
          } catch {
            // Keep using stored token until it fails on a real call
          }
          return;
        } catch {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
        }
      }

      try {
        const { data } = await api.post('/auth/refresh');
        api.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
        localStorage.setItem(TOKEN_KEY, data.accessToken);
        if (data.user) {
          const u = { ...data.user, collegeName: data.college?.name };
          setUser(u);
          localStorage.setItem(USER_KEY, JSON.stringify(u));
        }
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    restoreAuth();
  }, []);

  const login = (token: string, userData: User) => {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    setUser(userData);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore errors on logout
    }
    delete api.defaults.headers.common['Authorization'];
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    window.location.href = '/';
  };

  const loginWithGoogle = async (credential: string) => {
    const { data } = await api.post('/auth/google', { idToken: credential });
    api.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
    localStorage.setItem(TOKEN_KEY, data.accessToken);
    const u = { ...data.user, collegeName: data.college?.name };
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
    return { user: u, isNewUser: data.isNewUser };
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, loginWithGoogle, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
