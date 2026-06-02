import axios from 'axios';

export const STUDENT_API_URL = import.meta.env.VITE_API_URL ?? '';
export const ADMIN_API_URL = import.meta.env.VITE_ADMIN_API_URL || 'http://localhost:3001';
export const SUPER_API_URL = import.meta.env.VITE_SUPER_API_URL || 'http://localhost:3002';

export const api = axios.create({
  baseURL: STUDENT_API_URL,
  withCredentials: true,
  headers: {
    'Bypass-Tunnel-Reminder': 'true'
  }
});

api.interceptors.request.use((config) => {
  if (config.url?.startsWith('/admin')) {
    config.baseURL = ADMIN_API_URL;
  } else if (config.url?.startsWith('/super')) {
    config.baseURL = SUPER_API_URL;
  }
  
  const token = localStorage.getItem('mirai_student_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Do not attempt silent refresh for core auth endpoints to prevent infinite retry/reload loops
    const isAuthEndpoint = originalRequest.url?.includes('/auth/refresh') ||
                           originalRequest.url?.includes('/auth/login') ||
                           originalRequest.url?.includes('/auth/signup') ||
                           originalRequest.url?.includes('/auth/google');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      try {
        // Attempt silent refresh
        const { data } = await axios.post(`${STUDENT_API_URL}/auth/refresh`, {}, { withCredentials: true });
        
        // The new access token is returned in data.accessToken
        const newToken = data.accessToken;
        
        // Update the failed request with the new token
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        
        // Also update the default instance header
        api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
        
        // Save the new token to localStorage so subsequent navigations don't use the expired one
        localStorage.setItem('mirai_student_token', newToken);
        
        return api(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem('mirai_student_token');
        localStorage.removeItem('mirai_student_user');
        return Promise.reject(refreshError);
      }
    }

    if (error.response?.data?.error?.message && Array.isArray(error.response.data.error.message)) {
      error.response.data.error.message = error.response.data.error.message.map((m: any) => `${m.path?.join('.') || 'Field'}: ${m.message}`).join(', ');
    }

    return Promise.reject(error);
  }
);
