import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000',
});

/** Extrae un mensaje legible de un error de axios (`detail` puede ser texto o una lista de validación). */
export function getErrorMessage(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map((issue) => issue.msg).join('. ');
  return fallback;
}

export default api;
