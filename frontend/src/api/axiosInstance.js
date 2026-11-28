import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('driveease_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('driveease_token');
      localStorage.removeItem('driveease_user');
      window.dispatchEvent(new CustomEvent('driveease:unauthorized'));
      error.userMessage = 'Session expired. Please sign in again.';
    } else if (status === 403) {
      error.userMessage = 'Access denied. You do not have permission to perform this action.';
    } else if (status === 502 || status === 503 || status === 504) {
      error.userMessage =
        error.response?.data?.message ||
        'Backend service is currently unavailable. Please retry in a few seconds.';
    } else if (error.code === 'ECONNABORTED') {
      error.userMessage = 'Request timed out. Please check backend connectivity and try again.';
    } else if (!error.response) {
      error.userMessage = 'Network error: Unable to reach API Gateway at ' + API_BASE_URL;
    }
    return Promise.reject(error);
  }
);

export { API_BASE_URL };
export default axiosInstance;
