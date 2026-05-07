import axios from 'axios';
import { useAuthStore } from '../hooks/useAuth';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_URL,
  timeout: 120000, // 2 minutes for large uploads
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach access token
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 and token refresh
let isRefreshing = false;
let refreshSubscribers = [];

const subscribeTokenRefresh = (cb) => {
  refreshSubscribers.push(cb);
};

const onRefreshed = (token) => {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      error.response?.data?.code === 'TOKEN_EXPIRED' &&
      !originalRequest._retry
    ) {
      if (isRefreshing) {
        return new Promise((resolve) => {
          subscribeTokenRefresh((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(api(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = useAuthStore.getState().refreshToken;
        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        const response = await axios.post(`${API_URL}/api/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = response.data;

        useAuthStore.getState().setTokens(accessToken, newRefreshToken);
        isRefreshing = false;
        onRefreshed(accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        refreshSubscribers = [];
        useAuthStore.getState().logout();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  logout: () => api.post('/api/auth/logout'),
  getMe: () => api.get('/api/auth/me'),
  changePassword: (data) => api.put('/api/auth/password', data),
  refresh: (refreshToken) => api.post('/api/auth/refresh', { refreshToken }),
};

// Files API
export const filesApi = {
  list: (params) => api.get('/api/files', { params }),
  upload: (formData, onProgress) =>
    api.post('/api/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
      timeout: 300000, // 5 minutes for uploads
    }),
  download: (id) =>
    api.get(`/api/files/${id}/download`, {
      responseType: 'arraybuffer',
      timeout: 300000,
    }),
  delete: (id) => api.delete(`/api/files/${id}`),
  createShare: (id, data) => api.post(`/api/files/${id}/share`, data),
  getKeys: () => api.get('/api/files/keys'),
};

// Share API (public)
export const shareApi = {
  getInfo: (token, password) =>
    axios.get(`${API_URL}/api/share/${token}`, {
      params: { info: 'true', ...(password ? { password } : {}) },
    }),
  download: (token, password) =>
    axios.get(`${API_URL}/api/share/${token}`, {
      params: password ? { password } : {},
      responseType: 'arraybuffer',
      timeout: 300000,
    }),
};

// Plans API
export const plansApi = {
  getPlans: () => axios.get(`${API_URL}/api/plans`),
  adminGetPlans: () => api.get('/api/admin/plans'),
  adminCreatePlan: (data) => api.post('/api/admin/plans', data),
  adminUpdatePlan: (id, data) => api.patch(`/api/admin/plans/${id}`, data),
  adminDeletePlan: (id) => api.delete(`/api/admin/plans/${id}`),
  assignPlan: (userId, planId) => api.patch(`/api/admin/users/${userId}/plan`, { planId }),
};

export default api;
