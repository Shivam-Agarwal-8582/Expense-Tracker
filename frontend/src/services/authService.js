import api, { normalizeEntity } from './api';

export const authService = {
  register: async (payload) => {
    const { data } = await api.post('/auth/register', {
      ...payload,
      fullName: payload.fullName || payload.name,
    });
    return {
      success: data.success,
      message: data.message,
      user: normalizeEntity(data.data?.user),
    };
  },
  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return {
      success: data.success,
      message: data.message,
      user: normalizeEntity(data.data?.user),
    };
  },
  logout: async () => {
    const { data } = await api.post('/auth/logout');
    return data;
  },
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return {
      success: data.success,
      user: normalizeEntity(data.data?.user),
    };
  },
  forgotPassword: async (email) => {
    const { data } = await api.post('/auth/forgot-password', { email });
    return {
      success: data.success,
      message: data.message,
      ...(data.data || {}),
    };
  },
  resetPassword: async (payload) => {
    const { data } = await api.post('/auth/reset-password', payload);
    return {
      success: data.success,
      message: data.message,
      user: normalizeEntity(data.data?.user),
    };
  },
  updateProfile: async (payload) => {
    const { data } = await api.put('/auth/profile', {
      ...payload,
      ...(payload.name && !payload.fullName ? { fullName: payload.name } : {}),
    });
    return {
      success: data.success,
      message: data.message,
      user: normalizeEntity(data.data?.user),
    };
  },
  changePassword: async (payload) => {
    const { data } = await api.put('/auth/change-password', payload);
    return data;
  },
};
