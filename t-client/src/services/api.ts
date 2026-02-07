import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Your computer's local IP address for mobile testing
const LOCAL_IP = '192.168.1.3';

// Use localhost for web, local IP for mobile devices
const API_URL = Platform.OS === 'web'
  ? 'http://localhost:8000/api'
  : `http://${LOCAL_IP}:8000/api`;

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
});

// Add token to requests
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  register: (data: { username: string; email: string; password: string; password2: string }) =>
    api.post('/auth/register/', data),
  login: (data: { username: string; password: string }) =>
    api.post('/auth/login/', data),
  logout: () => api.post('/auth/logout/'),
  getProfile: () => api.get('/auth/profile/'),
  updateProfile: (data: FormData) =>
    api.put('/auth/profile/', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// Timelines API
export const timelinesAPI = {
  list: (params?: { search?: string; ordering?: string; page?: number }) =>
    api.get('/timelines/', { params }),
  get: (id: number) => api.get(`/timelines/${id}/`),
  create: (data: { title: string; description?: string; is_private?: boolean }) =>
    api.post('/timelines/', data),
  update: (id: number, data: { title?: string; description?: string; is_private?: boolean }) =>
    api.patch(`/timelines/${id}/`, data),
  delete: (id: number) => api.delete(`/timelines/${id}/`),
  like: (id: number) => api.post(`/timelines/${id}/like/`),
  myTimelines: () => api.get('/timelines/my_timelines/'),
};

// Events API
export const eventsAPI = {
  list: (timelineId?: number) =>
    api.get('/events/', { params: timelineId ? { timeline: timelineId } : {} }),
  get: (id: number) => api.get(`/events/${id}/`),
  create: (data: FormData | Record<string, any>) => {
    if (data instanceof FormData) {
      return api.post('/events/', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return api.post('/events/', data);
  },
  update: (id: number, data: FormData | Record<string, any>) => {
    if (data instanceof FormData) {
      return api.patch(`/events/${id}/`, data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return api.patch(`/events/${id}/`, data);
  },
  delete: (id: number) => api.delete(`/events/${id}/`),
};

export default api;

