import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/authApi';

const AuthContext = createContext(null);

function decodeJwtPayload(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

function isTokenExpired(token) {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return false;
  return payload.exp * 1000 < Date.now();
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const saved = localStorage.getItem('driveease_token');
    if (saved && isTokenExpired(saved)) {
      localStorage.removeItem('driveease_token');
      localStorage.removeItem('driveease_user');
      return null;
    }
    return saved;
  });

  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('driveease_user');
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [checking, setChecking] = useState(Boolean(token));

  const logout = useCallback(() => {
    localStorage.removeItem('driveease_token');
    localStorage.removeItem('driveease_user');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener('driveease:unauthorized', onUnauthorized);
    return () => window.removeEventListener('driveease:unauthorized', onUnauthorized);
  }, [logout]);

  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }
    let active = true;
    authApi
      .me()
      .then((res) => {
        if (!active) return;
        const nextUser = { username: res.username, role: res.role };
        localStorage.setItem('driveease_user', JSON.stringify(nextUser));
        setUser(nextUser);
      })
      .catch(() => {
        if (!active) return;
        const claims = decodeJwtPayload(token);
        if (!claims || isTokenExpired(token)) {
          logout();
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [token, logout]);

  const persistSession = (res) => {
    const nextUser = { username: res.username, role: res.role || 'USER' };
    localStorage.setItem('driveease_token', res.token);
    localStorage.setItem('driveease_user', JSON.stringify(nextUser));
    setToken(res.token);
    setUser(nextUser);
    return nextUser;
  };

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    return persistSession(res);
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    return persistSession(res);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token),
        checking,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
