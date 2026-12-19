// Client HTTP unique : ajoute le jeton JWT, gère les erreurs et choisit la source des données :
//   VITE_USE_MOCK=true  -> faux serveur dans le navigateur (src/api/mock)
//   VITE_USE_MOCK=false -> vrai backend Express du dépôt, via l'adaptateur src/api/backend
import { mockRequest } from './mock/server';
import { backendRequest } from './backend/server';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const TOKEN_KEY = 'ecole-token';

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token) {
  try { localStorage.setItem(TOKEN_KEY, token); } catch { /* ignore */ }
}
export function clearToken() {
  try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

// Construit une query string en ignorant les valeurs vides
export function qs(params = {}) {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') p.append(k, v);
  });
  const s = p.toString();
  return s ? `?${s}` : '';
}

async function request(method, path, body) {
  const token = getToken();
  let status;
  let data = null;

  const res = await (USE_MOCK ? mockRequest : backendRequest)(method, path, body, token);
  status = res.status;
  data = res.body;

  if (status === 401 && !path.startsWith('/auth/login')) {
    window.dispatchEvent(new Event('auth:expired'));
  }
  if (status >= 400 || status === 0) {
    throw new ApiError(data?.message || `Erreur ${status}`, status, data?.errors);
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  put: (path, body) => request('PUT', path, body ?? {}),
  patch: (path, body) => request('PATCH', path, body ?? {}),
  del: (path) => request('DELETE', path),
};
