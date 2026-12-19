// Toutes les routes de l'API utilisées par le front (voir API.md pour le contrat complet).
import { api, qs } from './client';

export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const statsService = {
  get: () => api.get('/stats'),
};

export const etudiantService = {
  list: (params) => api.get(`/etudiants${qs(params)}`),
  get: (id) => api.get(`/etudiants/${id}`),
  inscriptions: (id) => api.get(`/etudiants/${id}/inscriptions`),
  create: (data) => api.post('/etudiants', data),
  update: (id, data) => api.put(`/etudiants/${id}`, data),
  remove: (id) => api.del(`/etudiants/${id}`),
};

export const formateurService = {
  list: (params) => api.get(`/formateurs${qs(params)}`),
  get: (id) => api.get(`/formateurs/${id}`),
  formations: (id) => api.get(`/formateurs/${id}/formations`),
  create: (data) => api.post('/formateurs', data),
  update: (id, data) => api.put(`/formateurs/${id}`, data),
  remove: (id) => api.del(`/formateurs/${id}`),
};

export const formationService = {
  list: (params) => api.get(`/formations${qs(params)}`),
  get: (id) => api.get(`/formations/${id}`),
  etudiants: (id) => api.get(`/formations/${id}/etudiants`),
  create: (data) => api.post('/formations', data),
  update: (id, data) => api.put(`/formations/${id}`, data),
  remove: (id, force = false) => api.del(`/formations/${id}${force ? '?force=true' : ''}`),
};

export const inscriptionService = {
  list: (params) => api.get(`/inscriptions${qs(params)}`),
  create: (data) => api.post('/inscriptions', data),
  annuler: (id) => api.patch(`/inscriptions/${id}/annuler`),
  noter: (id, note) => api.patch(`/inscriptions/${id}/note`, { note }),
};

export const meService = {
  inscriptions: () => api.get('/me/inscriptions'),
  notes: () => api.get('/me/notes'),
  formations: () => api.get('/me/formations'),
};

export const utilisateurService = {
  list: (params) => api.get(`/utilisateurs${qs(params)}`),
  create: (data) => api.post('/utilisateurs', data),
  update: (id, data) => api.patch(`/utilisateurs/${id}`, data),
  remove: (id) => api.del(`/utilisateurs/${id}`),
};
