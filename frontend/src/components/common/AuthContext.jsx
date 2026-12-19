import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../../services';
import { tokenStore } from '../../services/apiClient';

const AuthContext = createContext(null);
const USER_KEY = 'capullet_user';
/** Penanda untuk halaman Login: tampilkan "Sesi berakhir" sekali setelah dikeluarkan otomatis. */
export const SESSION_EXPIRED_KEY = 'capullet:sesi-berakhir';
const RECHECK_MS = 5 * 60 * 1000;

/** Waktu kedaluwarsa token (ms) dari isi JWT; null bila tidak terbaca. */
function tokenExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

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

  // Token kedaluwarsa / dicabut (respons 401) -> keluar otomatis
  useEffect(() => {
    const onUnauthorized = () => {
      sessionStorage.setItem(SESSION_EXPIRED_KEY, '1');
      clearSession();
    };
    window.addEventListener('auth:unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized);
  }, [clearSession]);

  // Cek sesi sebelum admin mulai mengetik, bukan baru saat menekan Simpan (agar isian form tidak hilang):
  // - saat kembali ke tab (paling sering sekali per 5 menit) → tanya server (menangkap token yang dicabut);
  // - tiap menit: bila menurut jam perangkat token sudah lewat waktunya → pastikan ke server dulu,
  //   agar admin tidak dikeluarkan hanya karena jam HP/laptop salah.
  // Respons 401 dari /auth/me ditangani interceptor → event auth:unauthorized di atas.
  const loggedIn = Boolean(user);
  useEffect(() => {
    if (!loggedIn) return undefined;
    let lastCheck = Date.now();
    const verify = () => {
      lastCheck = Date.now();
      authApi.me().catch(() => {});
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastCheck > RECHECK_MS) verify();
    };
    const timer = setInterval(() => {
      const expiry = tokenExpiry(tokenStore.get() || '');
      if (expiry && expiry <= Date.now() && Date.now() - lastCheck > 30 * 1000) verify();
    }, 60 * 1000);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [loggedIn]);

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
