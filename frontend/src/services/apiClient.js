import axios from 'axios';
import { API_URL } from '../utils/config';

/**
 * HTTP client (Axios) untuk RESTful API Capullet.
 *
 * Format respons yang diharapkan dari backend:
 *   sukses : { "success": true,  "message": "...", "data": <payload> }
 *   gagal  : { "success": false, "message": "Pesan error", "errors": { field: "..." } }
 *
 * Backend: folder /backend (Node.js + Express + MySQL). Saat development, Vite meneruskan
 * /api dan /uploads ke http://localhost:5000 (lihat vite.config.js).
 */

const TOKEN_KEY = 'capullet_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status = 0, errors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

/** Instance Axios bersama: semua request ke backend lewat sini. */
export const http = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json' },
  // parameter kosong (undefined / null / '') tidak ikut dikirim
  paramsSerializer: {
    serialize: (params) => {
      const search = new URLSearchParams();
      Object.entries(params || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') search.append(key, value);
      });
      return search.toString();
    },
  },
});

// Sisipkan token admin di setiap request
http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const onUnauthorized = (path) => {
  if (path.startsWith('/auth/login')) return;
  tokenStore.clear();
  window.dispatchEvent(new Event('auth:unauthorized'));
};

// Ubah semua kegagalan menjadi ApiError dengan pesan dari backend
http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      return Promise.reject(new ApiError('Tidak ada koneksi. Cek internetmu, lalu coba lagi.'));
    }
    const { status, data } = error.response;
    if (status === 401) onUnauthorized(error.config?.url || '');
    const json = data && typeof data === 'object' ? data : {};
    return Promise.reject(new ApiError(json.message || 'Ada gangguan. Coba lagi sebentar lagi.', status, json.errors));
  },
);

/**
 * Kirim request ke backend dan kembalikan isi `data` dari respons.
 * FormData (upload foto) otomatis dikirim sebagai multipart oleh Axios.
 */
export async function request(method, path, { params, body } = {}) {
  const response = await http.request({ method, url: path, params, data: body });
  return response.data?.data;
}

export const api = {
  get: (path, params) => request('GET', path, { params }),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body) => request('PUT', path, { body }),
  patch: (path, body) => request('PATCH', path, { body }),
  del: (path) => request('DELETE', path),
};
