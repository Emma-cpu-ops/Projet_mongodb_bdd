// Validation côté client : elle améliore l'expérience utilisateur,
// mais le backend DOIT refaire les mêmes contrôles (on ne fait jamais confiance au client).
import { NIVEAUX, CATEGORIES } from './constants';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_RE = /^[\p{L}][\p{L}' -]{0,59}$/u;

function personne(v, errors) {
  if (!v.nom?.trim()) errors.nom = 'Le nom est obligatoire.';
  else if (!NAME_RE.test(v.nom.trim())) errors.nom = 'Lettres, espaces, tirets et apostrophes uniquement.';
  if (!v.prenom?.trim()) errors.prenom = 'Le prénom est obligatoire.';
  else if (!NAME_RE.test(v.prenom.trim())) errors.prenom = 'Lettres, espaces, tirets et apostrophes uniquement.';
  if (!EMAIL_RE.test(v.email?.trim() || '')) errors.email = 'Adresse email invalide.';
}

export function validatePassword(p, required) {
  if (!p) return required ? 'Le mot de passe est obligatoire.' : null;
  if (p.length < 8 || !/[A-Z]/.test(p) || !/\d/.test(p)) {
    return '8 caractères minimum, dont une majuscule et un chiffre.';
  }
  return null;
}

export function validateEtudiant(v, isNew) {
  const errors = {};
  personne(v, errors);
  if (!NIVEAUX.includes(v.niveau)) errors.niveau = 'Choisissez un niveau.';
  if (isNew) {
    const pe = validatePassword(v.password, false);
    if (pe) errors.password = pe;
  }
  return errors;
}

export function validateFormateur(v, isNew) {
  const errors = {};
  personne(v, errors);
  if (!v.specialite?.trim()) errors.specialite = 'La spécialité est obligatoire.';
  if (isNew) {
    const pe = validatePassword(v.password, false);
    if (pe) errors.password = pe;
  }
  return errors;
}

export function validateFormation(v) {
  const errors = {};
  if (!v.titre?.trim()) errors.titre = 'Le titre est obligatoire.';
  else if (v.titre.trim().length < 3) errors.titre = '3 caractères minimum.';
  else if (v.titre.length > 120) errors.titre = '120 caractères maximum.';
  if (!v.description?.trim()) errors.description = 'La description est obligatoire.';
  else if (v.description.trim().length < 5) errors.description = '5 caractères minimum.';
  if (!CATEGORIES.includes(v.categorie)) errors.categorie = 'Choisissez une catégorie.';
  if (v.prix === '' || Number(v.prix) < 0) errors.prix = 'Prix positif obligatoire.';
  if (!Number.isInteger(Number(v.dureeHeures)) || Number(v.dureeHeures) < 1) errors.dureeHeures = 'Nombre d’heures entier ≥ 1.';
  if (!Number.isInteger(Number(v.capaciteMax)) || Number(v.capaciteMax) < 1) errors.capaciteMax = 'Nombre entier ≥ 1.';
  if (!v.formateurId) errors.formateurId = 'Choisissez un formateur.';
  if (!v.dateDebut) errors.dateDebut = 'Date obligatoire.';
  if (!v.dateFin) errors.dateFin = 'Date obligatoire.';
  else if (v.dateDebut && v.dateFin <= v.dateDebut) errors.dateFin = 'La fin doit être après le début.';
  return errors;
}

export function validateNote(value) {
  if (value === '' || value === null) return null;
  const n = Number(value);
  if (Number.isNaN(n) || n < 0 || n > 20) return 'Note entre 0 et 20.';
  return null;
}
