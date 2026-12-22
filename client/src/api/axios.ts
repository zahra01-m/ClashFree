import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api',
});

// Adds the JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired token sends the user back to the login page instead of leaving a broken screen
api.interceptors.response.use(undefined, (err) => {
  if (err.response?.status === 401 && !String(err.config?.url).startsWith('/auth/') && localStorage.getItem('token')) {
    localStorage.removeItem('token'); localStorage.removeItem('user');
    window.location.assign('/login');
  }
  return Promise.reject(err);
});

export default api;

/** Turns any axios error into one readable sentence for the UI. */
export function apiError(err: unknown): string {
  const e = err as { response?: { status?: number; data?: any }; message?: string };
  const d = e.response?.data;
  if (d?.failed?.reason) return d.failed.reason;          // 422 from /generate
  if (d?.reason) return d.reason;                          // 409 from PUT /entry/:id
  if (e.response?.status === 503) return 'Scheduler service is waking up or offline. Try again in a few seconds.';
  return d?.message ?? e.message ?? 'Something went wrong';
}
