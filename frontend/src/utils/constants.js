// Valeurs alignées sur le schéma MongoDB du projet (db/01_schema_indexes.js)
// et sur les constantes du backend (src/config/constants.js).
export const NIVEAUX = ['L1', 'L2', 'L3', 'M1', 'M2'];

// Catégories présentes dans la base peuplée par db/02_seed.js
export const CATEGORIES = [
  'Bases de données',
  'Développement web',
  'Data & IA',
  'Réseaux & Sécurité',
  'Cloud & DevOps',
  'Gestion & Management',
  'Marketing & Design',
  'Langues',
];

// Spécialités des formateurs (texte libre côté backend, liste proposée dans le formulaire)
export const SPECIALITES = [
  'Développement web',
  'Bases de données',
  'Intelligence artificielle',
  'Réseaux',
  'Cybersécurité',
  'Gestion de projet',
  'Marketing digital',
  'Langues',
  'Design UX',
  'Cloud & DevOps',
];

export const STATUTS_PERSONNE = ['actif', 'inactif'];
export const STATUTS_ETUDIANT = ['actif', 'inactif', 'diplome'];
export const STATUTS_FORMATION = ['ouverte', 'en_cours', 'terminee', 'annulee'];
export const STATUTS_INSCRIPTION = ['active', 'terminee', 'annulee'];
export const ROLES = { admin: 'Administrateur', formateur: 'Formateur', etudiant: 'Étudiant' };

// Libellés affichés pour les valeurs stockées en base
export const LABELS = {
  actif: 'Actif',
  inactif: 'Inactif',
  diplome: 'Diplômé',
  ouverte: 'Ouverte',
  en_cours: 'En cours',
  terminee: 'Terminée',
  annulee: 'Annulée',
  active: 'Active',
  admin: 'Administrateur',
  formateur: 'Formateur',
  etudiant: 'Étudiant',
};
export const label = (v) => LABELS[v] || v;

export const BADGES = {
  actif: 'success',
  inactif: 'secondary',
  diplome: 'info',
  ouverte: 'success',
  en_cours: 'primary',
  terminee: 'secondary',
  annulee: 'danger',
  active: 'success',
  admin: 'dark',
  formateur: 'primary',
  etudiant: 'info',
};
