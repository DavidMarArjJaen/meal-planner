import axios from 'axios';

// En producción (servido desde FastAPI en el mismo origen) usamos rutas relativas
// para que funcione desde cualquier IP de la red Wi-Fi sin problemas de CORS.
const defaultBaseURL = import.meta.env.PROD
  ? ''
  : `http://${window.location.hostname}:8000`;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? defaultBaseURL,
});

/** Extrae un mensaje legible de un error de axios (`detail` puede ser texto o una lista de validación). */
export function getErrorMessage(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map((issue) => issue.msg).join('. ');
  return fallback;
}

export default api;
