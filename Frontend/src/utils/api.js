import axios from 'axios';
import { STORAGE_KEYS } from './constants';
import { storage } from './storage';

// Base API instance
const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: Number(import.meta.env.VITE_API_TIMEOUT) || 15000,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true', // Skip ngrok warning page
  },
});

// Request Interceptor: attach token
API.interceptors.request.use(
  (config) => {
    const token = storage.get(STORAGE_KEYS.TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: handle data unwrapping & 401
API.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;
    
    // Handle 401 expired token
    if (error.response?.status === 401 && !originalRequest._retry) {
      const refreshToken = storage.get(STORAGE_KEYS.REFRESH_TOKEN);
      
      // If we have a refresh token, try refreshing once
      if (refreshToken && !originalRequest.url?.includes('/auth/refresh-token')) {
        originalRequest._retry = true;
        try {
          const res = await axios.post(
            `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'}/auth/refresh-token`,
            { refreshToken }
          );
          if (res.data?.success && res.data.data?.token) {
            storage.set(STORAGE_KEYS.TOKEN, res.data.data.token);
            originalRequest.headers.Authorization = `Bearer ${res.data.data.token}`;
            return API(originalRequest);
          }
        } catch (refreshErr) {
          // Token refresh failed, clear session
          storage.remove(STORAGE_KEYS.TOKEN);
          storage.remove(STORAGE_KEYS.REFRESH_TOKEN);
          storage.remove(STORAGE_KEYS.USER);
          window.location.href = '/login';
          return Promise.reject(refreshErr);
        }
      } else {
        storage.remove(STORAGE_KEYS.TOKEN);
        storage.remove(STORAGE_KEYS.REFRESH_TOKEN);
        storage.remove(STORAGE_KEYS.USER);
      }
    }

    return Promise.reject({
      message: error.response?.data?.message || error.message || 'Terjadi kesalahan sistem',
      status: error.response?.status,
      data: error.response?.data,
    });
  }
);

export default API;

// ============================================
// API ENDPOINTS HELPER FUNCTIONS
// ============================================

// Authentication
export const authAPI = {
  login: (email, password) => API.post('/auth/login', { email, password }),
  register: (nama, email, password) => API.post('/auth/register', { nama, email, password }),
  logout: () => API.post('/auth/logout'),
  refreshToken: (refreshToken) => API.post('/auth/refresh-token', { refreshToken }),
  forgotPassword: (email) => API.post('/auth/forgot-password', { email }),
  resetPassword: (token, newPassword) => API.post('/auth/reset-password', { token, newPassword }),
};

// Users
export const userAPI = {
  getProfile: () => API.get('/users/me'),
  getStats: () => API.get('/users/me/stats'),
  updateProfile: (data) => API.put('/users/me', data),
  changePassword: (data) => API.put('/users/me/password', {
    oldPassword: data.currentPassword || data.oldPassword,
    newPassword: data.newPassword
  }),
  getHistory: (params) => API.get('/results/user/history', { params }),
  uploadAvatar: (formData) =>
    API.post('/users/upload-avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// Quizzes
export const quizAPI = {
  getAll: (params) => API.get('/quizzes', { params }),
  getOpen: (params) => API.get('/quizzes/open', { params }),
  getByClass: (classId, params) => API.get(`/quizzes/classes/${classId}`, { params }),
  getById: (id) => API.get(`/quizzes/${id}`),
  create: (data) => API.post('/quizzes', data),
  update: (id, data) => API.put(`/quizzes/${id}`, data),
  publish: (id) => API.post(`/quizzes/${id}/publish`),
  close: (id) => API.post(`/quizzes/${id}/close`),
  updateStatus: (id, status) => API.patch(`/quizzes/${id}/status`, { status }),
  startAttempt: (data) => API.post('/quiz-attempts', typeof data === 'object' ? data : { id_kuis: data }),
  getAttempt: (id) => API.get(`/quiz-attempts/${id}`),
  saveAnswer: (attemptId, data) => API.post(`/quiz-attempts/${attemptId}/answers`, data),
  recordExit: (attemptId) => API.post(`/quiz-attempts/${attemptId}/exit`),
  submitAttempt: (attemptId, data = {}) => API.post(`/quiz-attempts/${attemptId}/submit`, data),
  getAttemptResults: (attemptId) => API.get(`/quiz-attempts/${attemptId}/results`),
  getQuizHistory: (quizId) => API.get(`/quiz-attempts/quiz/${quizId}/history`),
  getUserAttempts: (quizId) => API.get(`/quiz-attempts/quiz/${quizId}/history`),
};

// Categories
export const categoryAPI = {
  getAll: (params) => API.get('/categories', { params }),
  getById: (id) => API.get(`/categories/${id}`),
};

// Classes
export const classAPI = {
  getAll: (params) => API.get('/classes', { params }),
  getById: (id) => API.get(`/classes/${id}`),
  create: (data) => API.post('/classes', data),
  update: (id, data) => API.put(`/classes/${id}`, data),
  delete: (id) => API.delete(`/classes/${id}`),
  joinClass: (kode_kelas) => API.post('/classes/join', { kode_kelas }),
  getMembers: (id, params) => API.get(`/classes/${id}/members`, { params }),
  removeMember: (classId, memberId) => API.delete(`/classes/${classId}/members/${memberId}`),
};

// Results & Leaderboards
export const resultAPI = {
  getQuizResults: (quizId, params) => API.get(`/results/quizzes/${quizId}`, { params }),
  getQuizAnalytics: (quizId) => API.get(`/results/quizzes/${quizId}/analytics`),
  getLeaderboard: (classId, params) => API.get(`/results/leaderboard/classes/${classId}`, { params }),
  getUserHistory: (params) => API.get('/results/user/history', { params }),
  getUserStatistics: () => API.get('/results/user/statistics'),
  getUserProgress: (params) => API.get('/results/user/progress', { params }),
  exportQuizResults: (quizId, format = 'xlsx') => API.get(`/results/quizzes/${quizId}/export?format=${format}`, { responseType: 'blob' }),
  exportLeaderboard: (classId, format = 'xlsx') => API.get(`/results/leaderboard/classes/${classId}/export?format=${format}`, { responseType: 'blob' }),
  getAttemptForGrading: (attemptId) => API.get(`/results/attempts/${attemptId}`),
  gradeAttempt: (attemptId, grades) => API.put(`/results/attempts/${attemptId}/grade`, { grades }),
};

// Questions (Teacher)
export const questionAPI = {
  getAll: (params) => API.get('/questions', { params }),
  getById: (id) => API.get(`/questions/${id}`),
  create: (data) => API.post('/questions', data),
  update: (id, data) => API.put(`/questions/${id}`, data),
  delete: (id) => API.delete(`/questions/${id}`),
  search: (params) => API.get('/questions/search', { params }),
};

// Admin
export const adminAPI = {
  getAnalytics: () => API.get('/admin/analytics'),
  getDashboard: () => API.get('/admin/dashboard'),
  getTeacherRankings: (params) => API.get('/admin/teachers/rankings', { params }),
  getStudentActivity: (params) => API.get('/admin/students/activity', { params }),
  getHealth: () => API.get('/admin/health'),
  
  // Users
  getAllUsers: (params) => API.get('/admin/users', { params }),
  createUser: (data) => API.post('/admin/users', data),
  updateUser: (id, data) => API.put(`/admin/users/${id}`, data),
  deleteUser: (id) => API.delete(`/admin/users/${id}`),
  
  // Classes (Full CRUD)
  getAllClasses: (params) => API.get('/admin/classes', { params }),
  getClassMembers: (classId) => API.get(`/admin/classes/${classId}/members`),
  createClass: (data) => API.post('/admin/classes', data),
  updateClass: (id, data) => API.put(`/admin/classes/${id}`, data),
  deleteClass: (id) => API.delete(`/admin/classes/${id}`),
  
  // Quizzes (Full CRUD + Publish/Close)
  getAllQuizzes: (params) => API.get('/admin/quizzes', { params }),
  createQuiz: (data) => API.post('/admin/quizzes', data),
  updateQuiz: (id, data) => API.put(`/admin/quizzes/${id}`, data),
  deleteQuiz: (id) => API.delete(`/admin/quizzes/${id}`),
  publishQuiz: (id) => API.put(`/admin/quizzes/${id}/publish`),
  closeQuiz: (id) => API.put(`/admin/quizzes/${id}/close`),
  
  // Categories
  getAllCategories: (params) => API.get('/admin/categories', { params }),
  createCategory: (data) => API.post('/admin/categories', data),
  updateCategory: (id, data) => API.put(`/admin/categories/${id}`, data),
  deleteCategory: (id) => API.delete(`/admin/categories/${id}`),
};

// Notifications
export const notificationAPI = {
  getAll: (params) => API.get('/notifications', { params }),
  getUnreadCount: () => API.get('/notifications/unread-count'),
  markAsRead: (id) => API.put(`/notifications/${id}/read`),
  markAllAsRead: () => API.put('/notifications/read-all'),
  delete: (id) => API.delete(`/notifications/${id}`),
};

// Teacher
export const teacherAPI = {
  getStats: () => API.get('/teacher/stats'),
  getClasses: (params) => API.get('/teacher/classes', { params }),
  createClass: (data) => API.post('/teacher/classes', data),
  deleteClass: (id) => API.delete(`/teacher/classes/${id}`),
  getQuizzes: (params) => API.get('/teacher/quizzes', { params }),
  createQuiz: (data) => API.post('/teacher/quizzes', data),
  deleteQuiz: (id) => API.delete(`/teacher/quizzes/${id}`),
  
  // Question import & template
  downloadTemplate: () => API.get('/teacher/questions/template', { responseType: 'blob' }),
  importQuestions: (formData) => API.post('/teacher/questions/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
};
