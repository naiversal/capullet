import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../../services';
import { tokenStore } from '../../services/apiClient';

const AuthContext = createContext(null);
const USER_KEY = 'capullet_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return tokenStore.get() ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
    } catch {
      return null;
    }
  });
  const [checking, setChecking] = useState(Boolean(tokenStore.get()));

  const clearSession = useCallback(() => {
    tokenStore.clear();
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  // Validasi token yang tersimpan saat aplikasi dibuka
  useEffect(() => {
    if (!tokenStore.get()) return;
    authApi
      .me()
      .then((me) => {
        // weakPassword hanya diketahui saat login → pertahankan dari data tersimpan
        let stored = null;
        try {
          stored = JSON.parse(localStorage.getItem(USER_KEY));
        } catch {
          stored = null;
        }
        const merged = { ...me, weakPassword: Boolean(stored?.weakPassword) };
        setUser(merged);
        localStorage.setItem(USER_KEY, JSON.stringify(merged));
      })
      // hanya keluar bila sesi memang tidak berlaku (401); saat server lambat / restart / error 5xx / 429,
      // data admin yang tersimpan tetap dipakai agar pekerjaan yang belum disimpan tidak hilang
      .catch((err) => {
        if (err?.status === 401) clearSession();
      })
      .finally(() => setChecking(false));
  }, [clearSession]);

  // Token kedaluwarsa (respons 401) -> keluar otomatis
  useEffect(() => {
    window.addEventListener('auth:unauthorized', clearSession);
    return () => window.removeEventListener('auth:unauthorized', clearSession);
  }, [clearSession]);

  const login = useCallback(async (username, password) => {
    const { token, user: me } = await authApi.login(username, password);
    tokenStore.set(token);
    localStorage.setItem(USER_KEY, JSON.stringify(me));
    setUser(me);
    return me;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  /** Ganti kata sandi: server mencabut semua token lama dan mengirim token baru untuk sesi ini. */
  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const { token } = await authApi.changePassword(currentPassword, newPassword);
    tokenStore.set(token);
    setUser((prev) => {
      const next = { ...prev, weakPassword: false };
      localStorage.setItem(USER_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), checking, login, logout, changePassword }),
    [user, checking, login, logout, changePassword],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
