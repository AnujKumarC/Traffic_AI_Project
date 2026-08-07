import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 120000,
});

// Request interceptor
api.interceptors.request.use(
  (config) => config,
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('[API Error]', error?.response?.data || error.message);
    return Promise.reject(error);
  }
);

// ── Dashboard ──────────────────────────────────────────────────────────────
export const getDashboard = () => api.get('/dashboard');

// ── Cameras ────────────────────────────────────────────────────────────────
export const getCameras = () => api.get('/cameras');

// ── Detections ─────────────────────────────────────────────────────────────
export const getDetections = (params = {}) => api.get('/detections', { params });

// ── Violations ─────────────────────────────────────────────────────────────
export const getViolations = (params = {}) => api.get('/violations', { params });
export const getViolationDetail = (id) => api.get(`/violations/${id}`);
export const updateViolationStatus = (id, status) =>
  api.put(`/violations/${id}/status`, { status });

// ── ANPR ───────────────────────────────────────────────────────────────────
export const getAnprRecords = (params = {}) => api.get('/anpr', { params });
export const searchAnpr = (plate) => api.get('/anpr/search', { params: { plate } });

// ── Analytics ──────────────────────────────────────────────────────────────
export const getAnalytics = () => api.get('/analytics');

// ── History ────────────────────────────────────────────────────────────────
export const getHistory = (params = {}) => api.get('/history', { params });
export const exportHistoryCsv = (params = {}) =>
  api.get('/history/export', { params, responseType: 'blob' });

// ── Reports ────────────────────────────────────────────────────────────────
export const getReports = () => api.get('/reports');
export const generateReport = (payload) => api.post('/reports/generate', payload);

// ── Settings ───────────────────────────────────────────────────────────────
export const getSettings = () => api.get('/settings');
export const updateSettings = (payload) => api.put('/settings', payload);

// ── AI Processing ──────────────────────────────────────────────────────────
export const processImage = (formData) =>
  api.post('/process-image/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    responseType: 'blob',
    timeout: 120000,
  });

export const processVideo = (formData, onUploadProgress) =>
  api.post('/process-cctv/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    responseType: 'blob',
    timeout: 600000,
    onUploadProgress,
  });

export default api;
