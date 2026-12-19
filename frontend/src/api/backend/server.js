// Adaptateur entre le front et le vrai backend Express du dépôt (branche dev / mix-test).
//
// Le backend renvoie { success, data } avec les documents MongoDB bruts, sans pagination,
// sans jointures ni statistiques. Pour que les pages restent simples, ce module :
//   - LECTURES : charge un instantané des collections autorisées pour le rôle connecté
//     (5 requêtes au plus, gardées en cache quelques secondes), puis réutilise les routes
//     du faux serveur (filtres, tri, pagination, jointures, statistiques) sur ces données ;
//   - ÉCRITURES : appelle les vraies routes de l'API, puis vide le cache.
// Le reste du front ne voit aucune différence avec le mode démo.
import { dispatch } from '../mock/server';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';
const CACHE_MS = 60000; // le backend limite à 300 requêtes / 15 min par IP
const DEFAULT_PASSWORDS = { etudiant: 'Etudiant123!', formateur: 'Formateur123!' };

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };

// ---------- appel HTTP brut vers Express ----------
async function call(method, path, body, token) {
  let res;
  try {
    res = await fetch(BASE_URL + path, {
      method,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    fail(0, 'Impossible de joindre le serveur. Le backend est-il démarré (npm run dev à la racine du dépôt) ?');
  }
  let json = null;
  try { json = await res.json(); } catch { /* corps vide */ }
  if (res.status === 502 || res.status === 504) {
    fail(0, 'Le backend ne répond pas sur http://localhost:3000. Lancez-le avec npm run dev à la racine du dépôt.');
  }
  if (!res.ok) fail(res.status, json?.message || `Erreur ${res.status}`);
  return json?.data;
}

// ---------- normalisation des documents MongoDB ----------
// Le backend échappe le HTML à l'enregistrement (anti-XSS) : on décode pour l'affichage.
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x2F;': '/' };
const decode = (s) => (typeof s === 'string' ? s.replace(/&(amp|lt|gt|quot|#39|#x2F);/g, (m) => ENTITIES[m]) : s);
const day = (d) => (d ? String(d).slice(0, 10) : d); // "2027-02-02T00:00:00.000Z" -> "2027-02-02"
const id = (v) => (v == null ? v : String(v));

function clean(doc, dates = []) {
  const out = {};
  Object.entries(doc).forEach(([k, v]) => { out[k] = decode(v); });
  dates.forEach((k) => { if (out[k]) out[k] = day(out[k]); });
  return out;
}
const normEtudiant = (e) => clean(e, ['dateCreation']);
const normFormateur = (f) => clean(f);
function normFormation(f) {
  const { nbInscrits, ...rest } = clean(f, ['dateDebut', 'dateFin', 'dateCreation']);
  return { ...rest, formateurId: id(f.formateurId), nbInscritsStocke: nbInscrits ?? 0 };
}
const normInscription = (i) => ({
  ...clean(i, ['dateInscription', 'dateNote', 'dateAnnulation']),
  etudiantId: id(i.etudiantId),
  formationId: id(i.formationId),
});

// Compte utilisateur -> forme attendue par le front (voir API.md)
function normUser(u, { etudiants = [], formateurs = [] } = {}, profil = null) {
  const refId = id(u.refId);
  const p = profil
    || (u.role === 'etudiant' && etudiants.find((e) => e._id === refId))
    || (u.role === 'formateur' && formateurs.find((f) => f._id === refId))
    || null;
  return {
    _id: id(u._id),
    nom: decode(u.nom) || p?.nom || (u.role === 'admin' ? 'Administrateur' : u.email.split('@')[0]),
    prenom: decode(u.prenom) || p?.prenom || '',
    email: u.email,
    role: u.role,
    actif: u.statut === 'actif',
    ...(u.role === 'etudiant' ? { etudiantId: refId } : {}),
    ...(u.role === 'formateur' ? { formateurId: refId } : {}),
    dateCreation: day(u.dateCreation),
    derniereConnexion: u.derniereConnexion || null,
  };
}

// Récupère le profil (nom, prénom) lié au compte connecté
async function userWithProfile(raw, token) {
  let profil = null;
  try {
    if (raw.role === 'etudiant' && raw.refId) profil = await call('GET', `/etudiants/${raw.refId}`, undefined, token);
    if (raw.role === 'formateur' && raw.refId) profil = await call('GET', `/formateurs/${raw.refId}`, undefined, token);
  } catch { /* profil indisponible : on garde l'email */ }
  return normUser(raw, {}, profil ? clean(profil) : null);
}

// ---------- instantané des données (cache) ----------
let cache = { key: null, at: 0, promise: null };
export const invalidate = () => { cache = { key: null, at: 0, promise: null }; };

async function loadSnapshot(user, token) {
  const get = (p) => call('GET', p, undefined, token);
  const [formations, formateurs, inscriptions] = await Promise.all([
    get('/formations'), get('/formateurs'), get('/inscriptions'),
  ]);
  let etudiants = [];
  let utilisateurs = [];
  if (user.role === 'admin') {
    [etudiants, utilisateurs] = await Promise.all([get('/etudiants'), get('/users')]);
  } else if (user.role === 'formateur') {
    etudiants = await get('/etudiants');
  } else if (user.etudiantId) {
    etudiants = [await get(`/etudiants/${user.etudiantId}`)];
  }
  const d = {
    etudiants: etudiants.map(normEtudiant),
    formateurs: formateurs.map(normFormateur),
    formations: formations.map(normFormation),
    inscriptions: [],
    utilisateurs: [],
  };
  const fids = new Set(d.formations.map((f) => f._id));
  // On ignore les inscriptions orphelines (formation supprimée)
  d.inscriptions = inscriptions.map(normInscription).filter((i) => fids.has(i.formationId));
  d.utilisateurs = utilisateurs.map((u) => normUser(u, d));
  // Même ordre qu'en base pour les listes non triées par le front
  d.etudiants.sort((a, b) => a.nom.localeCompare(b.nom));
  return d;
}

function snapshot(user, token) {
  const key = `${user._id}|${token}`;
  if (cache.key === key && cache.promise && Date.now() - cache.at < CACHE_MS) return cache.promise;
  const promise = loadSnapshot(user, token).catch((e) => { invalidate(); throw e; });
  cache = { key, at: Date.now(), promise };
  return promise;
}

// Utilisateur courant (gardé en mémoire pour éviter un /auth/me à chaque requête)
let current = { token: null, user: null };
async function currentUser(token) {
  if (!token) fail(401, 'Authentification requise. Veuillez vous connecter.');
  if (current.token === token && current.user) return current.user;
  const data = await call('GET', '/auth/me', undefined, token);
  const user = await userWithProfile(data.user, token);
  current = { token, user };
  return user;
}

// ---------- corps envoyés au backend ----------
const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
const ETUDIANT_FIELDS = ['nom', 'prenom', 'email', 'niveau', 'statut'];
const FORMATEUR_FIELDS = ['nom', 'prenom', 'email', 'specialite', 'statut'];
const FORMATION_FIELDS = ['titre', 'description', 'categorie', 'prix', 'dureeHeures', 'capaciteMax', 'formateurId', 'dateDebut', 'dateFin', 'statut'];
const userStatut = (statut) => (statut === 'inactif' ? 'inactif' : 'actif');

// Crée le compte de connexion lié à un étudiant ou un formateur (le backend ne le fait pas)
async function createAccount(role, profil, password, token) {
  try {
    await call('POST', '/users', {
      nom: profil.nom,
      prenom: profil.prenom,
      email: profil.email,
      password: password || DEFAULT_PASSWORDS[role],
      role,
      statut: userStatut(profil.statut),
      refId: id(profil._id),
    }, token);
  } catch (e) {
    fail(e.status || 400, `Fiche enregistrée, mais le compte de connexion n’a pas pu être créé : ${e.message}`);
  }
}
async function findAccount(refId, token) {
  const users = await call('GET', '/users', undefined, token);
  return users.find((u) => id(u.refId) === refId) || null;
}

// ---------- routes d'écriture (et d'authentification) ----------
const routes = [];
const on = (method, pattern, handler) => routes.push({
  method,
  re: new RegExp(`^${pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`),
  handler,
});

on('POST', '/auth/login', async ({ body }) => {
  const data = await call('POST', '/auth/login', { email: body.email, password: body.password });
  const user = await userWithProfile(data.user, data.token);
  current = { token: data.token, user };
  invalidate();
  return { token: data.token, user };
});
on('GET', '/auth/me', async ({ user }) => user);
on('POST', '/auth/logout', async ({ token }) => {
  await call('POST', '/auth/logout', undefined, token);
  current = { token: null, user: null };
  invalidate();
  return { message: 'Déconnecté.' };
});

// Étudiants
on('POST', '/etudiants', async ({ body, token }) => {
  const e = await call('POST', '/etudiants', pick(body, ETUDIANT_FIELDS), token);
  await createAccount('etudiant', e, body.password, token);
  return normEtudiant(e);
});
on('PUT', '/etudiants/:id', async ({ params, body, token }) => {
  const e = await call('PUT', `/etudiants/${params.id}`, pick(body, ETUDIANT_FIELDS), token);
  const account = await findAccount(params.id, token);
  if (account && account.statut !== userStatut(e.statut)) {
    await call('PATCH', `/users/${account._id}`, { statut: userStatut(e.statut) }, token);
  }
  return normEtudiant(e);
});
on('DELETE', '/etudiants/:id', async ({ params, token }) => {
  const account = await findAccount(params.id, token);
  await call('DELETE', `/etudiants/${params.id}`, undefined, token);
  if (account) await call('DELETE', `/users/${account._id}`, undefined, token);
  return { message: 'Étudiant supprimé.' };
});

// Formateurs
on('POST', '/formateurs', async ({ body, token }) => {
  const f = await call('POST', '/formateurs', pick(body, FORMATEUR_FIELDS), token);
  await createAccount('formateur', f, body.password, token);
  return normFormateur(f);
});
on('PUT', '/formateurs/:id', async ({ params, body, token }) => {
  const f = await call('PUT', `/formateurs/${params.id}`, pick(body, FORMATEUR_FIELDS), token);
  const account = await findAccount(params.id, token);
  if (account && account.statut !== userStatut(f.statut)) {
    await call('PATCH', `/users/${account._id}`, { statut: userStatut(f.statut) }, token);
  }
  return normFormateur(f);
});
on('DELETE', '/formateurs/:id', async ({ params, token }) => {
  const account = await findAccount(params.id, token);
  await call('DELETE', `/formateurs/${params.id}`, undefined, token);
  if (account) await call('DELETE', `/users/${account._id}`, undefined, token);
  return { message: 'Formateur supprimé.' };
});

// Formations (la suppression forcée n'existe pas côté backend : il refuse avec un 409)
on('POST', '/formations', async ({ body, token }) => normFormation(await call('POST', '/formations', pick(body, FORMATION_FIELDS), token)));
on('PUT', '/formations/:id', async ({ params, body, token }) => (
  normFormation(await call('PUT', `/formations/${params.id}`, pick(body, FORMATION_FIELDS), token))
));
on('DELETE', '/formations/:id', async ({ params, token }) => {
  await call('DELETE', `/formations/${params.id}`, undefined, token);
  return { message: 'Formation supprimée.' };
});

// Inscriptions
on('POST', '/inscriptions', async ({ body, user, token }) => {
  const payload = user.role === 'etudiant' ? { formationId: body.formationId } : pick(body, ['etudiantId', 'formationId']);
  return normInscription(await call('POST', '/inscriptions', payload, token));
});
on('PATCH', '/inscriptions/:id/annuler', async ({ params, user, token }) => {
  if (user.role === 'etudiant') {
    // Règle du cahier des charges : l'étudiant n'annule que si la formation n'a pas commencé
    const d = await snapshot(user, token);
    const i = d.inscriptions.find((x) => x._id === params.id);
    const f = i && d.formations.find((x) => x._id === i.formationId);
    if (f && f.dateDebut <= new Date().toISOString().slice(0, 10)) {
      fail(409, 'Impossible d’annuler : la formation a déjà commencé.');
    }
  }
  return normInscription(await call('PATCH', `/inscriptions/${params.id}/annuler`, {}, token));
});
on('PATCH', '/inscriptions/:id/note', async ({ params, body, token }) => {
  if (body.note === null || body.note === '') fail(400, 'L’API ne permet pas d’effacer une note : saisissez une valeur entre 0 et 20.');
  return normInscription(await call('PATCH', `/inscriptions/${params.id}/note`, { note: Number(body.note) }, token));
});

// Comptes utilisateurs
on('POST', '/utilisateurs', async ({ body, token }) => {
  const u = await call('POST', '/users', { ...pick(body, ['nom', 'prenom', 'email', 'password']), role: 'admin' }, token);
  return normUser(u);
});
on('PATCH', '/utilisateurs/:id', async ({ params, body, user, token }) => {
  if (body.password) fail(400, 'L’API ne permet pas encore de modifier le mot de passe d’un autre compte.');
  if (params.id === user._id && body.actif === false) fail(409, 'Vous ne pouvez pas désactiver votre propre compte.');
  const u = await call('PATCH', `/users/${params.id}`, { statut: body.actif ? 'actif' : 'inactif' }, token);
  return normUser(u);
});
on('DELETE', '/utilisateurs/:id', async ({ params, user, token }) => {
  if (params.id === user._id) fail(409, 'Vous ne pouvez pas supprimer votre propre compte.');
  const d = await snapshot(user, token);
  const u = d.utilisateurs.find((x) => x._id === params.id);
  if (u && u.role !== 'admin') fail(409, 'Supprimez plutôt l’étudiant ou le formateur associé à ce compte.');
  await call('DELETE', `/users/${params.id}`, undefined, token);
  return { message: 'Compte supprimé.' };
});

// ---------- point d'entrée (même interface que mockRequest) ----------
export async function backendRequest(method, fullPath, body, token) {
  const path = fullPath.split('?')[0];
  try {
    const route = routes.find((r) => r.method === method && r.re.test(path));
    const user = path === '/auth/login' ? null : await currentUser(token);
    if (route) {
      const params = path.match(route.re).groups || {};
      const result = await route.handler({ params, body: body || {}, user, token });
      if (method !== 'GET') invalidate();
      return { status: method === 'POST' ? 201 : 200, body: result };
    }
    if (method !== 'GET') return { status: 404, body: { message: `Route introuvable : ${method} ${path}` } };
    // Lecture : routes du faux serveur appliquées aux données réelles
    const d = await snapshot(user, token);
    return dispatch(d, method, fullPath, null, user);
  } catch (e) {
    if (method !== 'GET') invalidate();
    if (e instanceof HttpError) {
      if (e.status === 401) current = { token: null, user: null };
      return { status: e.status, body: { message: e.message } };
    }
    console.error(e);
    return { status: 500, body: { message: 'Erreur inattendue dans le front (voir la console).' } };
  }
}
