import axios from 'axios';
import demoAdapter, { DEMO_MODE } from './demoBackend';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

/* No backend URL configured: the app runs on the demo backend, which answers
   the same routes in the browser. Set VITE_API_URL and this line goes quiet. */
if (DEMO_MODE) client.defaults.adapter = demoAdapter;

/**
 * Origin of the backend (scheme + host), used to build WebSocket URLs.
 * - Dev:  Vite proxies /ws to the backend, so same-origin works.
 * - Prod: VITE_API_URL points at the deployed backend domain.
 */
export function getBackendOrigin() {
  const api = import.meta.env.VITE_API_URL || '/api/v1';
  try {
    return new URL(api, window.location.origin).origin;
  } catch {
    return window.location.origin;
  }
}

client.interceptors.request.use((config) => {
  const access = localStorage.getItem('access_token');
  if (access) {
    config.headers.Authorization = `Bearer ${access}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/token/refresh/') &&
      !originalRequest.url?.includes('/auth/login/')
    ) {
      originalRequest._retry = true;
      const refresh = localStorage.getItem('refresh_token');
      if (refresh) {
        try {
          const { data } = await axios.post(
            `${client.defaults.baseURL}/auth/token/refresh/`,
            { refresh }
          );
          localStorage.setItem('access_token', data.access);
          localStorage.setItem('refresh_token', data.refresh || refresh);
          originalRequest.headers.Authorization = `Bearer ${data.access}`;
          return client(originalRequest);
        } catch {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
        }
      } else {
        localStorage.removeItem('access_token');
      }
      const path = window.location.pathname;
      if (path !== '/login' && path !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default client;
