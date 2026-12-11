import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { useTheme } from './ThemeContext';
import { hideSplashScreen, NativeTokenStorage } from '../utils/nativeBridge';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const loadUser = useCallback(async () => {
    try {
      const data = await authService.getMe();
      setUser(data.user);
      if (data.user?.theme) {
        setTheme(data.user.theme);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
      hideSplashScreen();
    }
  }, [setTheme]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const register = async (payload) => {
    const data = await authService.register(payload);
    if (data.token) {
      await NativeTokenStorage.setToken(data.token);
    }
    setUser(data.user);
    if (data.user?.theme) setTheme(data.user.theme);
    return data;
  };

  const login = async (payload) => {
    const data = await authService.login(payload);
    if (data.token) {
      await NativeTokenStorage.setToken(data.token);
    }
    setUser(data.user);
    if (data.user?.theme) setTheme(data.user.theme);
    return data;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      await NativeTokenStorage.clearToken();
      setUser(null);
    }
  };

  const updateUserProfile = async (payload) => {
    const data = await authService.updateProfile(payload);
    setUser(data.user);
    if (data.user?.theme) setTheme(data.user.theme);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        setUser,
        loadUser,
        register,
        login,
        logout,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
