/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { login as apiLogin, register as apiRegister, getMe, logout as apiLogout } from '../api/auth';
import { getHomePathForRole } from '../navigation/roleNavigation';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadUser = useCallback(async () => {
    const access = localStorage.getItem('access_token');
    if (!access) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await getMe();
      setUser(data);
    } catch {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- bootstrapping the session from stored tokens requires async state updates
    loadUser();
  }, [loadUser]);

  const persistTokens = ({ access, refresh }) => {
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
  };

  const resolvePostLoginPath = (role, redirectTo) => {
    // Owners and admins always land on their workspace — never cross-role.
    if (role !== 'customer') {
      return getHomePathForRole(role);
    }
    // Customers honour "return to intended page" when the guard captured one.
    if (redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('/login')) {
      return redirectTo;
    }
    return getHomePathForRole(role);
  };

  const login = async (email, password, otp, redirectTo) => {
    const { data } = await apiLogin(email, password, otp);
    persistTokens(data.tokens || data);
    const { data: me } = await getMe();
    setUser(me);
    navigate(resolvePostLoginPath(me.role, redirectTo));
  };

  const register = async (payload) => {
    await apiRegister(payload);
    const { data } = await apiLogin(payload.email, payload.password);
    persistTokens(data.tokens || data);
    const { data: me } = await getMe();
    setUser(me);
    navigate(getHomePathForRole(me.role));
  };

  const logout = useCallback(async () => {
    const refresh = localStorage.getItem('refresh_token');
    // Best-effort server-side revocation; local cleanup always happens.
    try {
      if (refresh) await apiLogout(refresh);
    } catch {
      /* token already invalid or network issue -- nothing to do */
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
    navigate('/');
  }, [navigate]);

  const updateUser = (patch) => {
    setUser((prev) => ({ ...prev, ...patch }));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
