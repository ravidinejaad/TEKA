import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, userAPI } from '../utils/api';
import { STORAGE_KEYS } from '../utils/constants';
import { storage, clearLegacyLocalStorage } from '../utils/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => storage.get(STORAGE_KEYS.TOKEN, null));
  const [loading, setLoading] = useState(true);

  // Sync session on mount & ensure localStorage stays clean
  useEffect(() => {
    clearLegacyLocalStorage();

    async function initAuth() {
      const storedToken = storage.get(STORAGE_KEYS.TOKEN);
      if (storedToken) {
        try {
          const res = await userAPI.getProfile();
          if (res?.data) {
            const userData = {
              id: res.data.id_user || res.data.id,
              id_user: res.data.id_user || res.data.id,
              nama: res.data.nama || res.data.name,
              name: res.data.nama || res.data.name,
              email: res.data.email,
              role: res.data.role,
            };
            setUser(userData);
          } else {
            storage.remove(STORAGE_KEYS.TOKEN);
            storage.remove(STORAGE_KEYS.REFRESH_TOKEN);
            setUser(null);
            setToken(null);
          }
        } catch (err) {
          console.warn('Session verification failed:', err);
          storage.remove(STORAGE_KEYS.TOKEN);
          storage.remove(STORAGE_KEYS.REFRESH_TOKEN);
          setUser(null);
          setToken(null);
        }
      }
      setLoading(false);
    }

    initAuth();
  }, []);

  const login = async (email, password) => {
    const res = await authAPI.login(email, password);
    if (res?.data) {
      const { token: newToken, refreshToken, id_user, nama, email: userEmail, role } = res.data;

      const userData = {
        id: id_user,
        id_user: id_user,
        nama: nama,
        name: nama,
        email: userEmail,
        role: role,
      };

      storage.set(STORAGE_KEYS.TOKEN, newToken);
      if (refreshToken) storage.set(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
      setToken(newToken);
      setUser(userData);
      return userData;
    }
    throw new Error(res?.message || 'Login gagal');
  };

  const register = async (nama, email, password) => {
    const res = await authAPI.register(nama, email, password);
    if (res?.data) {
      const { token: newToken, refreshToken, id_user, nama: userName, email: userEmail, role } = res.data;

      const userData = {
        id: id_user,
        id_user: id_user,
        nama: userName,
        name: userName,
        email: userEmail,
        role: role,
      };

      storage.set(STORAGE_KEYS.TOKEN, newToken);
      if (refreshToken) storage.set(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
      setToken(newToken);
      setUser(userData);
      return res.data;
    }
    throw new Error(res?.message || 'Registrasi gagal');
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Ignore network errors on logout
    } finally {
      storage.remove(STORAGE_KEYS.TOKEN);
      storage.remove(STORAGE_KEYS.REFRESH_TOKEN);
      clearLegacyLocalStorage();
      setUser(null);
      setToken(null);
    }
  };

  const updateUser = (updatedFields) => {
    setUser((prev) => ({ ...prev, ...updatedFields }));
  };

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    loading,
    login,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
