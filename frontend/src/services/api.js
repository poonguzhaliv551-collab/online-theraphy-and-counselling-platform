import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5005/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle authorization errors (e.g. expired tokens)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // If we are on client-side, we can let the page refresh or redirect to login.
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// API Endpoints
const apiService = {
  // Auth Operations
  auth: {
    register: (data) => api.post('/auth/register', data),
    verifyOtp: (data) => api.post('/auth/verify-otp', data),
    login: (data) => api.post('/auth/login', data),
    forgotPassword: (data) => api.post('/auth/forgot-password', data),
    resetPassword: (data) => api.post('/auth/reset-password', data),
    me: () => api.get('/auth/me')
  },

  // Therapist Profile Operations
  therapists: {
    getAll: (params) => api.get('/therapists', { params }),
    getById: (id) => api.get(`/therapists/${id}`),
    getMyProfile: () => api.get('/therapists/profile/me'),
    updateProfile: (data) => api.put('/therapists/profile', data),
    updateAvailability: (data) => api.put('/therapists/availability', data)
  },

  // Appointment Scheduling Operations
  appointments: {
    book: (data) => api.post('/appointments', data),
    list: () => api.get('/appointments'),
    updateStatus: (id, status) => api.put(`/appointments/${id}/status`, { status }),
    updateNotes: (id, sessionNotes) => api.put(`/appointments/${id}/notes`, { sessionNotes })
  },

  // Assessment & Screening Operations
  assessments: {
    submit: (data) => api.post('/assessments', data),
    getHistory: (userId) => api.get('/assessments', { params: userId ? { userId } : {} })
  },

  // Wellness Resources
  resources: {
    list: (params) => api.get('/resources', { params }),
    create: (data) => api.post('/resources', data)
  },

  // Administrative Dashboard Controls
  admin: {
    getMetrics: () => api.get('/admin/metrics'),
    getPendingTherapists: () => api.get('/admin/therapists/pending'),
    verifyTherapist: (id, status) => api.put(`/admin/therapists/${id}/verify`, { status }),
    getAllUsers: () => api.get('/admin/users'),
    toggleVerify: (id) => api.put(`/admin/users/${id}/toggle-verify`)
  },

  // Notification Operations
  notifications: {
    list: () => api.get('/notifications'),
    markRead: (id) => api.put(`/notifications/${id}/read`),
    markAllRead: () => api.put('/notifications/read-all')
  }
};

export default apiService;
