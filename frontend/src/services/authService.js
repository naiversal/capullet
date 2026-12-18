import { api } from './apiClient';

export const authApi = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  /** → { token } baru; semua token lama otomatis tidak berlaku */
  changePassword: (currentPassword, newPassword) => api.put('/auth/password', { currentPassword, newPassword }),
};

/** Log aktivitas admin. params: search, action, start, end, page, limit → { logs, total, page, limit, retentionDays } */
export const activityApi = {
  list: (params) => api.get('/activity-logs', params),
};

/** Riwayat pemakaian layanan AI (deskripsi produk & analisis sentimen). */
export const aiHistoryApi = {
  list: (params) => api.get('/ai-history', params),
};
