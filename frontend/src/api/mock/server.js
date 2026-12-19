// Faux serveur qui imite l'API Express décrite dans API.md.
// Il applique les mêmes règles de gestion que le vrai backend, pour que le front
// puisse être développé et testé avant que l'API soit prête.
import { generateDb, DEMO_PASSWORDS } from './seed';
import { NIVEAUX, CATEGORIES, STATUTS_FORMATION, STATUTS_PERSONNE, STATUTS_ETUDIANT } from '../../utils/constants';

const KEY = 'ecole-mockdb-v2'; // v2 : statuts et champs alignés sur MongoDB
let db = null;

function load() {
  if (db) return db;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      db = JSON.parse(raw);
      return db;
    }
  } catch { /* stockage indisponible */ }
  db = generateDb();
  persist();
  return db;
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* ignore */ }
}
export function resetMockDb() {
  db = generateDb();
  persist();
}

export function getDemoAccounts() {
  const d = load();
  const graded = (eid) => d.inscriptions.filter((i) => i.etudiantId === eid && i.note != null).length;
  const etu = [...d.etudiants].sort((a, b) => graded(b._id) - graded(a._id))[0];
  const countF = (fid) => d.formations.filter((f) => f.formateurId === fid)
    .reduce((s, f) => s + d.inscriptions.filter((i) => i.formationId === f._id).length, 0);
  const form = [...d.formateurs].sort((a, b) => countF(b._id) - countF(a._id))[0];
  return [
    { role: 'admin', label: 'Administrateur', email: 'admin@ecole.fr', password: DEMO_PASSWORDS.admin },
    { role: 'formateur', label: 'Formateur', email: form.email, password: DEMO_PASSWORDS.formateur },
    { role: 'etudiant', label: 'Étudiant', email: etu.email, password: DEMO_PASSWORDS.etudiant },
  ];
}

// ---------- utilitaires ----------
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };
const newId = () => Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (s) => String(s ?? '').trim();
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const matches = (search, ...fields) => !search || fields.some((f) => norm(f).includes(norm(search)));
const today = () => new Date().toISOString().slice(0, 10);
const avg = (arr) => (arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) / 100 : null);

function paginate(list, q) {
  const limit = Math.min(200, Math.max(1, parseInt(q.limit, 10) || 10));
  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(pages, Math.max(1, parseInt(q.page, 10) || 1));
  return { data: list.slice((page - 1) * limit, page * limit), total, page, pages, limit };
}
const publicUser = ({ password, ...u }) => u;
// Une inscription « occupe une place » tant qu'elle n'est pas annulée (statuts MongoDB : active, terminee, annulee)
const valide = (i) => i.statut !== 'annulee';
const validInsc = (d, fid) => d.inscriptions.filter((i) => i.formationId === fid && valide(i));

function formationOut(d, f) {
  const { nbInscritsStocke, ...rest } = f;
  const fo = d.formateurs.find((x) => x._id === f.formateurId);
  const valides = validInsc(d, f._id);
  const notes = valides.filter((i) => i.note != null).map((i) => i.note);
  // Avec le vrai backend, on ne voit pas toutes les inscriptions selon le rôle :
  // on utilise alors le compteur nbInscrits stocké dans la collection formations.
  const nb = nbInscritsStocke ?? valides.length;
  return {
    ...rest,
    formateur: fo ? { _id: fo._id, nom: fo.nom, prenom: fo.prenom, email: fo.email } : null,
    nbInscrits: nb,
    placesRestantes: Math.max(0, f.capaciteMax - nb),
    moyenne: avg(notes),
  };
}
function inscriptionOut(d, i) {
  const e = d.etudiants.find((x) => x._id === i.etudiantId);
  const f = d.formations.find((x) => x._id === i.formationId);
  return {
    ...i,
    etudiant: e ? { _id: e._id, nom: e.nom, prenom: e.prenom, email: e.email, niveau: e.niveau } : null,
    formation: f ? { _id: f._id, titre: f.titre, categorie: f.categorie, dateDebut: f.dateDebut, dateFin: f.dateFin, formateurId: f.formateurId } : null,
  };
}

// ---------- validations (identiques à celles attendues côté backend) ----------
function checkPersonne(b, statuts = STATUTS_PERSONNE) {
  const out = { nom: str(b.nom), prenom: str(b.prenom), email: str(b.email).toLowerCase(), statut: b.statut || 'actif' };
  if (!out.nom || !out.prenom) fail(400, 'Le nom et le prénom sont obligatoires.');
  if (out.nom.length > 60 || out.prenom.length > 60) fail(400, 'Nom ou prénom trop long.');
  if (!EMAIL_RE.test(out.email)) fail(400, 'Adresse email invalide.');
  if (!statuts.includes(out.statut)) fail(400, 'Statut invalide.');
  return out;
}
function checkPassword(p, required) {
  if (!p && !required) return null;
  if (!p || p.length < 8 || !/[A-Z]/.test(p) || !/\d/.test(p)) {
    fail(400, 'Le mot de passe doit contenir au moins 8 caractères, une majuscule et un chiffre.');
  }
  return p;
}
function emailTaken(d, email, exceptUserFor) {
  return d.utilisateurs.some((u) => u.email === email && u !== exceptUserFor);
}
function checkFormation(d, b, existing) {
  const out = {
    titre: str(b.titre),
    description: str(b.description),
    categorie: b.categorie,
    prix: Number(b.prix),
    dureeHeures: Number(b.dureeHeures),
    capaciteMax: Number(b.capaciteMax),
    formateurId: b.formateurId,
    dateDebut: b.dateDebut,
    dateFin: b.dateFin,
    statut: b.statut || 'ouverte',
  };
  if (!out.titre || out.titre.length > 120) fail(400, 'Titre obligatoire (120 caractères max).');
  if (!CATEGORIES.includes(out.categorie)) fail(400, 'Catégorie invalide.');
  if (!(out.prix >= 0)) fail(400, 'Le prix doit être un nombre positif.');
  if (!(out.dureeHeures > 0)) fail(400, 'La durée doit être supérieure à 0.');
  if (!Number.isInteger(out.capaciteMax) || out.capaciteMax < 1) fail(400, 'Capacité maximale invalide.');
  if (!d.formateurs.some((f) => f._id === out.formateurId)) fail(400, 'Formateur responsable introuvable.');
  if (!out.dateDebut || !out.dateFin || out.dateFin < out.dateDebut) fail(400, 'Les dates sont invalides (fin avant début).');
  if (!STATUTS_FORMATION.includes(out.statut)) fail(400, 'Statut invalide.');
  if (existing && out.capaciteMax < validInsc(d, existing._id).length) {
    fail(409, 'La capacité ne peut pas être inférieure au nombre d’inscrits actuels.');
  }
  return out;
}

// ---------- routeur ----------
const routes = [];
const on = (method, pattern, roles, handler) => routes.push({
  method,
  re: new RegExp(`^${pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`),
  roles,
  handler,
});
const ALL = ['admin', 'formateur', 'etudiant'];

// Auth
on('POST', '/auth/login', null, ({ d, body }) => {
  const u = d.utilisateurs.find((x) => x.email === str(body.email).toLowerCase());
  if (!u || u.password !== body.password) fail(401, 'Email ou mot de passe incorrect.');
  if (!u.actif) fail(403, 'Ce compte est désactivé.');
  return { token: `mock.${u._id}`, user: publicUser(u) };
});
on('GET', '/auth/me', ALL, ({ user }) => publicUser(user));
on('POST', '/auth/logout', ALL, () => ({ message: 'Déconnecté.' }));

// Statistiques (tableau de bord admin)
on('GET', '/stats', ['admin'], ({ d }) => {
  const valides = d.inscriptions.filter(valide);
  const parFormation = d.formations
    .map((f) => ({ _id: f._id, titre: f.titre, count: valides.filter((i) => i.formationId === f._id).length }))
    .sort((a, b) => b.count - a.count);
  const cats = {};
  d.formations.forEach((f) => { cats[f.categorie] = (cats[f.categorie] || 0) + 1; });
  const notees = valides.filter((i) => i.note != null);
  const parEtu = {};
  notees.forEach((i) => { (parEtu[i.etudiantId] ||= []).push(i.note); });
  const topEtudiants = Object.entries(parEtu)
    .map(([id, notes]) => {
      const e = d.etudiants.find((x) => x._id === id);
      return { _id: id, nom: e?.nom, prenom: e?.prenom, niveau: e?.niveau, moyenne: avg(notes), nbNotes: notes.length };
    })
    .sort((a, b) => b.moyenne - a.moyenne)
    .slice(0, 5);
  const niveaux = {};
  d.etudiants.forEach((e) => { niveaux[e.niveau] = (niveaux[e.niveau] || 0) + 1; });
  return {
    totaux: {
      etudiants: d.etudiants.length,
      formateurs: d.formateurs.length,
      formations: d.formations.length,
      inscriptions: d.inscriptions.length,
    },
    inscriptionsParFormation: parFormation,
    formationsParCategorie: Object.entries(cats).map(([categorie, count]) => ({ categorie, count })),
    etudiantsParNiveau: NIVEAUX.map((niveau) => ({ niveau, count: niveaux[niveau] || 0 })),
    prixMoyen: avg(d.formations.map((f) => f.prix)),
    noteMoyenne: avg(notees.map((i) => i.note)),
    topFormations: parFormation.slice(0, 5),
    topEtudiants,
  };
});

// Étudiants
on('GET', '/etudiants', ['admin'], ({ d, q }) => {
  const list = d.etudiants
    .filter((e) => matches(q.search, e.nom, e.prenom, e.email))
    .filter((e) => !q.niveau || e.niveau === q.niveau)
    .filter((e) => !q.statut || e.statut === q.statut)
    .sort((a, b) => a.nom.localeCompare(b.nom));
  return paginate(list, q);
});
on('GET', '/etudiants/:id', ['admin'], ({ d, params }) => {
  const e = d.etudiants.find((x) => x._id === params.id) || fail(404, 'Étudiant introuvable.');
  return e;
});
on('GET', '/etudiants/:id/inscriptions', ['admin'], ({ d, params }) => {
  const list = d.inscriptions.filter((i) => i.etudiantId === params.id).map((i) => inscriptionOut(d, i));
  const notes = list.filter((i) => valide(i) && i.note != null).map((i) => i.note);
  return { inscriptions: list, moyenne: avg(notes) };
});
on('POST', '/etudiants', ['admin'], ({ d, body }) => {
  const data = checkPersonne(body, STATUTS_ETUDIANT);
  if (!NIVEAUX.includes(body.niveau)) fail(400, 'Niveau invalide.');
  if (d.etudiants.some((e) => e.email === data.email) || emailTaken(d, data.email)) fail(409, 'Cet email est déjà utilisé.');
  const password = checkPassword(body.password, false) || DEMO_PASSWORDS.etudiant;
  const e = { _id: newId(), ...data, niveau: body.niveau, dateCreation: today() };
  d.etudiants.push(e);
  d.utilisateurs.push({ _id: newId(), nom: e.nom, prenom: e.prenom, email: e.email, password, role: 'etudiant', etudiantId: e._id, actif: true });
  return e;
});
on('PUT', '/etudiants/:id', ['admin'], ({ d, params, body }) => {
  const e = d.etudiants.find((x) => x._id === params.id) || fail(404, 'Étudiant introuvable.');
  const data = checkPersonne(body, STATUTS_ETUDIANT);
  if (!NIVEAUX.includes(body.niveau)) fail(400, 'Niveau invalide.');
  const account = d.utilisateurs.find((u) => u.etudiantId === e._id);
  if (d.etudiants.some((x) => x.email === data.email && x._id !== e._id) || emailTaken(d, data.email, account)) {
    fail(409, 'Cet email est déjà utilisé.');
  }
  Object.assign(e, data, { niveau: body.niveau });
  if (account) Object.assign(account, { nom: e.nom, prenom: e.prenom, email: e.email, actif: e.statut !== 'inactif' });
  return e;
});
on('DELETE', '/etudiants/:id', ['admin'], ({ d, params }) => {
  if (!d.etudiants.some((x) => x._id === params.id)) fail(404, 'Étudiant introuvable.');
  d.etudiants = d.etudiants.filter((x) => x._id !== params.id);
  d.inscriptions = d.inscriptions.filter((i) => i.etudiantId !== params.id);
  d.utilisateurs = d.utilisateurs.filter((u) => u.etudiantId !== params.id);
  return { message: 'Étudiant supprimé.' };
});

// Formateurs
on('GET', '/formateurs', ['admin'], ({ d, q }) => {
  const list = d.formateurs
    .filter((f) => matches(q.search, f.nom, f.prenom, f.email, f.specialite))
    .filter((f) => !q.specialite || f.specialite === q.specialite)
    .filter((f) => !q.statut || f.statut === q.statut)
    .sort((a, b) => a.nom.localeCompare(b.nom))
    .map((f) => ({ ...f, nbFormations: d.formations.filter((x) => x.formateurId === f._id).length }));
  return paginate(list, q);
});
on('GET', '/formateurs/:id', ['admin'], ({ d, params }) => (
  d.formateurs.find((x) => x._id === params.id) || fail(404, 'Formateur introuvable.')
));
on('GET', '/formateurs/:id/formations', ['admin'], ({ d, params }) => (
  d.formations.filter((f) => f.formateurId === params.id).map((f) => formationOut(d, f))
));
on('POST', '/formateurs', ['admin'], ({ d, body }) => {
  const data = checkPersonne(body);
  const specialite = str(body.specialite);
  if (!specialite) fail(400, 'La spécialité est obligatoire.');
  if (d.formateurs.some((f) => f.email === data.email) || emailTaken(d, data.email)) fail(409, 'Cet email est déjà utilisé.');
  const password = checkPassword(body.password, false) || DEMO_PASSWORDS.formateur;
  const f = { _id: newId(), ...data, specialite };
  d.formateurs.push(f);
  d.utilisateurs.push({ _id: newId(), nom: f.nom, prenom: f.prenom, email: f.email, password, role: 'formateur', formateurId: f._id, actif: true });
  return f;
});
on('PUT', '/formateurs/:id', ['admin'], ({ d, params, body }) => {
  const f = d.formateurs.find((x) => x._id === params.id) || fail(404, 'Formateur introuvable.');
  const data = checkPersonne(body);
  const specialite = str(body.specialite);
  if (!specialite) fail(400, 'La spécialité est obligatoire.');
  const account = d.utilisateurs.find((u) => u.formateurId === f._id);
  if (d.formateurs.some((x) => x.email === data.email && x._id !== f._id) || emailTaken(d, data.email, account)) {
    fail(409, 'Cet email est déjà utilisé.');
  }
  Object.assign(f, data, { specialite });
  if (account) Object.assign(account, { nom: f.nom, prenom: f.prenom, email: f.email, actif: f.statut === 'actif' });
  return f;
});
on('DELETE', '/formateurs/:id', ['admin'], ({ d, params }) => {
  if (!d.formateurs.some((x) => x._id === params.id)) fail(404, 'Formateur introuvable.');
  const nb = d.formations.filter((f) => f.formateurId === params.id).length;
  if (nb > 0) fail(409, `Ce formateur est responsable de ${nb} formation(s). Réaffectez-les avant de le supprimer.`);
  d.formateurs = d.formateurs.filter((x) => x._id !== params.id);
  d.utilisateurs = d.utilisateurs.filter((u) => u.formateurId !== params.id);
  return { message: 'Formateur supprimé.' };
});

// Formations
on('GET', '/formations', ALL, ({ d, q }) => {
  const min = q.prixMin !== undefined && q.prixMin !== '' ? Number(q.prixMin) : null;
  const max = q.prixMax !== undefined && q.prixMax !== '' ? Number(q.prixMax) : null;
  let list = d.formations
    .filter((f) => matches(q.search, f.titre, f.description, f.categorie))
    .filter((f) => !q.categorie || f.categorie === q.categorie)
    .filter((f) => !q.statut || f.statut === q.statut)
    .filter((f) => !q.formateur || f.formateurId === q.formateur)
    .filter((f) => (min == null || f.prix >= min) && (max == null || f.prix <= max))
    .map((f) => formationOut(d, f));
  const sort = q.sort || 'dateDebut';
  const desc = sort.startsWith('-');
  const key = desc ? sort.slice(1) : sort;
  list.sort((a, b) => {
    const va = a[key]; const vb = b[key];
    const c = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb));
    return desc ? -c : c;
  });
  return paginate(list, { ...q, limit: q.limit || 12 });
});
on('GET', '/formations/:id', ALL, ({ d, params }) => {
  const f = d.formations.find((x) => x._id === params.id) || fail(404, 'Formation introuvable.');
  return formationOut(d, f);
});
on('GET', '/formations/:id/etudiants', ['admin', 'formateur'], ({ d, params, user }) => {
  const f = d.formations.find((x) => x._id === params.id) || fail(404, 'Formation introuvable.');
  if (user.role === 'formateur' && f.formateurId !== user.formateurId) fail(403, 'Cette formation ne vous est pas attribuée.');
  return d.inscriptions.filter((i) => i.formationId === f._id).map((i) => inscriptionOut(d, i))
    .sort((a, b) => (a.etudiant?.nom || '').localeCompare(b.etudiant?.nom || ''));
});
on('POST', '/formations', ['admin'], ({ d, body }) => {
  const f = { _id: newId(), ...checkFormation(d, body) };
  d.formations.push(f);
  return formationOut(d, f);
});
on('PUT', '/formations/:id', ['admin'], ({ d, params, body }) => {
  const f = d.formations.find((x) => x._id === params.id) || fail(404, 'Formation introuvable.');
  Object.assign(f, checkFormation(d, body, f));
  return formationOut(d, f);
});
on('DELETE', '/formations/:id', ['admin'], ({ d, params, q }) => {
  if (!d.formations.some((x) => x._id === params.id)) fail(404, 'Formation introuvable.');
  const nb = d.inscriptions.filter((i) => i.formationId === params.id).length;
  if (nb > 0 && q.force !== 'true') {
    fail(409, `Cette formation possède ${nb} inscription(s). Confirmez la suppression forcée pour supprimer aussi ses inscriptions.`);
  }
  d.formations = d.formations.filter((x) => x._id !== params.id);
  d.inscriptions = d.inscriptions.filter((i) => i.formationId !== params.id);
  return { message: 'Formation supprimée.' };
});

// Inscriptions
on('GET', '/inscriptions', ['admin'], ({ d, q }) => {
  const list = d.inscriptions
    .map((i) => inscriptionOut(d, i))
    .filter((i) => matches(q.search, i.etudiant?.nom, i.etudiant?.prenom, i.etudiant?.email))
    .filter((i) => !q.etudiant || i.etudiantId === q.etudiant)
    .filter((i) => !q.formation || i.formationId === q.formation)
    .filter((i) => !q.statut || i.statut === q.statut)
    .sort((a, b) => b.dateInscription.localeCompare(a.dateInscription));
  return paginate(list, q);
});
on('POST', '/inscriptions', ['admin', 'etudiant'], ({ d, body, user }) => {
  const etudiantId = user.role === 'etudiant' ? user.etudiantId : body.etudiantId;
  const e = d.etudiants.find((x) => x._id === etudiantId) || fail(404, 'Étudiant introuvable.');
  const f = d.formations.find((x) => x._id === body.formationId) || fail(404, 'Formation introuvable.');
  if (e.statut !== 'actif') fail(409, 'Cet étudiant est inactif.');
  if (f.statut !== 'ouverte') fail(409, 'Cette formation n’est pas ouverte aux inscriptions.');
  const existing = d.inscriptions.find((i) => i.etudiantId === e._id && i.formationId === f._id);
  if (existing && valide(existing)) fail(409, 'L’étudiant est déjà inscrit à cette formation.');
  if (validInsc(d, f._id).length >= f.capaciteMax) fail(409, 'Cette formation est complète.');
  if (existing) {
    Object.assign(existing, { statut: 'active', dateInscription: today(), note: null });
    return inscriptionOut(d, existing);
  }
  const i = { _id: newId(), etudiantId: e._id, formationId: f._id, dateInscription: today(), statut: 'active', note: null };
  d.inscriptions.push(i);
  return inscriptionOut(d, i);
});
on('PATCH', '/inscriptions/:id/annuler', ['admin', 'etudiant'], ({ d, params, user }) => {
  const i = d.inscriptions.find((x) => x._id === params.id) || fail(404, 'Inscription introuvable.');
  if (user.role === 'etudiant') {
    if (i.etudiantId !== user.etudiantId) fail(403, 'Vous ne pouvez annuler que vos propres inscriptions.');
    const f = d.formations.find((x) => x._id === i.formationId);
    if (f && f.dateDebut <= today()) fail(409, 'Impossible d’annuler : la formation a déjà commencé.');
  }
  if (i.statut === 'annulee') fail(409, 'Cette inscription est déjà annulée.');
  if (i.statut === 'terminee') fail(409, 'Impossible d’annuler une inscription déjà terminée.');
  i.statut = 'annulee';
  i.note = null;
  return inscriptionOut(d, i);
});
on('PATCH', '/inscriptions/:id/note', ['admin', 'formateur'], ({ d, params, body, user }) => {
  const i = d.inscriptions.find((x) => x._id === params.id) || fail(404, 'Inscription introuvable.');
  const f = d.formations.find((x) => x._id === i.formationId);
  if (user.role === 'formateur' && f?.formateurId !== user.formateurId) {
    fail(403, 'Vous ne pouvez noter que les étudiants inscrits à vos formations.');
  }
  if (i.statut === 'annulee') fail(409, 'Impossible de noter une inscription annulée.');
  const note = body.note === null || body.note === '' ? null : Number(body.note);
  if (note !== null && (Number.isNaN(note) || note < 0 || note > 20)) fail(400, 'La note doit être comprise entre 0 et 20.');
  i.note = note;
  // Comme le backend : une inscription notée passe au statut « terminee »
  i.statut = note === null ? 'active' : 'terminee';
  return inscriptionOut(d, i);
});

// Espace personnel
on('GET', '/me/inscriptions', ['etudiant'], ({ d, user }) => (
  d.inscriptions.filter((i) => i.etudiantId === user.etudiantId).map((i) => inscriptionOut(d, i))
    .sort((a, b) => (b.formation?.dateDebut || '').localeCompare(a.formation?.dateDebut || ''))
));
on('GET', '/me/notes', ['etudiant'], ({ d, user }) => {
  const notes = d.inscriptions
    .filter((i) => i.etudiantId === user.etudiantId && valide(i) && i.note != null)
    .map((i) => inscriptionOut(d, i));
  return { notes, moyenne: avg(notes.map((i) => i.note)) };
});
on('GET', '/me/formations', ['formateur'], ({ d, user }) => (
  d.formations.filter((f) => f.formateurId === user.formateurId).map((f) => formationOut(d, f))
    .sort((a, b) => b.dateDebut.localeCompare(a.dateDebut))
));

// Comptes utilisateurs
on('GET', '/utilisateurs', ['admin'], ({ d, q }) => {
  const list = d.utilisateurs
    .filter((u) => matches(q.search, u.nom, u.prenom, u.email))
    .filter((u) => !q.role || u.role === q.role)
    .map(publicUser)
    .sort((a, b) => a.role.localeCompare(b.role) || a.nom.localeCompare(b.nom));
  return paginate(list, q);
});
on('POST', '/utilisateurs', ['admin'], ({ d, body }) => {
  const data = checkPersonne(body);
  const password = checkPassword(body.password, true);
  if (emailTaken(d, data.email)) fail(409, 'Cet email est déjà utilisé.');
  const u = { _id: newId(), nom: data.nom, prenom: data.prenom, email: data.email, password, role: 'admin', actif: true };
  d.utilisateurs.push(u);
  return publicUser(u);
});
on('PATCH', '/utilisateurs/:id', ['admin'], ({ d, params, body, user }) => {
  const u = d.utilisateurs.find((x) => x._id === params.id) || fail(404, 'Compte introuvable.');
  if (u._id === user._id && body.actif === false) fail(409, 'Vous ne pouvez pas désactiver votre propre compte.');
  if (typeof body.actif === 'boolean') u.actif = body.actif;
  if (body.password) u.password = checkPassword(body.password, true);
  return publicUser(u);
});
on('DELETE', '/utilisateurs/:id', ['admin'], ({ d, params, user }) => {
  const u = d.utilisateurs.find((x) => x._id === params.id) || fail(404, 'Compte introuvable.');
  if (u._id === user._id) fail(409, 'Vous ne pouvez pas supprimer votre propre compte.');
  if (u.role !== 'admin') fail(409, 'Supprimez plutôt l’étudiant ou le formateur associé à ce compte.');
  d.utilisateurs = d.utilisateurs.filter((x) => x._id !== u._id);
  return { message: 'Compte supprimé.' };
});

// ---------- point d'entrée ----------
export async function mockRequest(method, fullPath, body, token) {
  await new Promise((res) => setTimeout(res, 120 + Math.random() * 180));
  const d = load();
  const userId = token?.startsWith('mock.') ? token.slice(5) : null;
  const user = d.utilisateurs.find((u) => u._id === userId && u.actif) || null;
  const res = dispatch(d, method, fullPath, body, user);
  if (method !== 'GET' && res.status < 400) persist();
  return res;
}

// Exécute une route sur un jeu de données donné. Réutilisé par le mode « backend réel »
// (src/api/backend/server.js) pour les lectures : filtres, tri, pagination, statistiques.
export function dispatch(d, method, fullPath, body, user) {
  const [path, query] = fullPath.split('?');
  const q = Object.fromEntries(new URLSearchParams(query || ''));
  for (const r of routes) {
    if (r.method !== method) continue;
    const m = path.match(r.re);
    if (!m) continue;
    if (r.roles) {
      if (!user) return { status: 401, body: { message: 'Session expirée, veuillez vous reconnecter.' } };
      if (!r.roles.includes(user.role)) return { status: 403, body: { message: 'Accès refusé.' } };
    }
    try {
      const result = r.handler({ d, q, params: m.groups || {}, body: body ? structuredClone(body) : {}, user });
      return { status: method === 'POST' ? 201 : 200, body: structuredClone(result) };
    } catch (e) {
      if (e instanceof HttpError) return { status: e.status, body: { message: e.message } };
      console.error(e);
      return { status: 500, body: { message: 'Erreur interne (mock).' } };
    }
  }
  return { status: 404, body: { message: `Route introuvable : ${method} ${path}` } };
}
