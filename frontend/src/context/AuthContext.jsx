import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { loginRequest, getCurrentUser } from '../api/api';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('tg-storage-token'));
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize user on mount or when token changes
  useEffect(() => {
    const initUser = async () => {
      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      try {
        const userData = await getCurrentUser();
        setUser(userData);
      } catch (error) {
        console.error('Failed to fetch user:', error);
        // Token might be invalid
        setToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initUser();
  }, [token]);

  // Persist token to localStorage
  useEffect(() => {
    if (token) {
      localStorage.setItem('tg-storage-token', token);
    } else {
      localStorage.removeItem('tg-storage-token');
    }
  }, [token]);

  const login = async (email, password) => {
    const response = await loginRequest({ email, password });
    setToken(response.token);
    setUser(response.user);
    return response;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({
      token,
      user,
      isLoggedIn: Boolean(token),
      isAdmin: user?.role === 'admin',
      groupId: user?.group_id,
      groupName: user?.group_name,
      login,
      logout,
      isLoading
    }),
    [token, user, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within AuthProvider');
  }
  return context;
}
