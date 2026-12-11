import axios from 'axios';
import { isNativePlatform, NativeTokenStorage } from '../utils/nativeBridge';

const resolveBaseUrl = () => {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) return '/api';
  if (raw === '/api' || raw.endsWith('/api')) return raw;
  return `${raw.replace(/\/+$/, '')}/api`;
};

const api = axios.create({
  baseURL: resolveBaseUrl(),
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  if (isNativePlatform()) {
    config.headers['X-Client-Platform'] = 'capacitor';
    const token = await NativeTokenStorage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const isNetworkError = !error.response;
    const status = error.response?.status;

    if (status === 401 && isNativePlatform()) {
      await NativeTokenStorage.clearToken();
    }

    const message = isNetworkError
      ? 'Unable to reach server. Please check your internet connection.'
      : error.response?.data?.message ||
        error.message ||
        'Something went wrong. Please try again.';

    return Promise.reject({
      ...error,
      message,
      status,
      isNetworkError,
    });
  }
);

export default api;
