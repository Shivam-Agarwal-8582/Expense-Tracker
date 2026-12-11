import axios from 'axios';

const resolveBaseUrl = () => {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) return '/api';
  if (raw === '/api' || raw.endsWith('/api')) return raw;
  return `${raw.replace(/\/+$/, '')}/api`;
};

const api = axios.create({
  baseURL: resolveBaseUrl(),
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const getCookieValue = (name) => {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
};

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    let csrfToken = getCookieValue('XSRF-TOKEN');
    if (!csrfToken && !config.url?.includes('/auth/csrf')) {
      try {
        await api.get('/auth/csrf');
        csrfToken = getCookieValue('XSRF-TOKEN');
      } catch {
        // Proceed and let backend validate
      }
    }
    if (csrfToken) {
      config.headers['X-XSRF-TOKEN'] = csrfToken;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Something went wrong. Please try again.';
    return Promise.reject({
      ...error,
      message,
      status: error.response?.status,
    });
  }
);

export const normalizeEntity = (item) => {
  if (!item || typeof item !== 'object') return item;
  return {
    ...item,
    _id: item.id ?? item._id,
  };
};

export default api;
