import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient, registerAuthFailureHandler, setAccessToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerAuthFailureHandler(clearSession);

    let active = true;
    async function hydrateSession() {
      try {
        const res = await apiClient.post('/auth/refresh');
        if (!active) return;
        setAccessToken(res.data.accessToken);
        setUser(res.data.user);
      } catch {
        if (!active) return;
        clearSession();
      } finally {
        if (active) setIsLoading(false);
      }
    }

    hydrateSession();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (email, password) => {
    const res = await apiClient.post('/auth/login', { email, password });
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network errors during logout cleanup
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = {
    user,
    role: user?.role ?? null,
    isAdmin: user?.role === 'NETWORK_ADMIN',
    isPharmacist: user?.role === 'PHARMACIST',
    isAuthenticated: Boolean(user),
    isLoading,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
