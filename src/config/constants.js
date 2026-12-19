const ROLES = Object.freeze({
  ADMIN: 'admin',
  FORMATEUR: 'formateur',
  ETUDIANT: 'etudiant',
});

const COLLECTIONS = Object.freeze({
  UTILISATEURS: 'utilisateurs',
  ETUDIANTS: 'etudiants',
  FORMATEURS: 'formateurs',
  FORMATIONS: 'formations',
  INSCRIPTIONS: 'inscriptions',
});

const STATUTS_UTILISATEUR = Object.freeze({
  ACTIF: 'actif',
  INACTIF: 'inactif',
});

const STATUTS_ETUDIANT = Object.freeze({
  ACTIF: 'actif',
  INACTIF: 'inactif',
  DIPLOME: 'diplome',
});

const NIVEAUX_ETUDIANT = Object.freeze({
  L1: 'L1',
  L2: 'L2',
  L3: 'L3',
  M1: 'M1',
  M2: 'M2',
});

const STATUTS_FORMATION = Object.freeze({
  OUVERTE: 'ouverte',
  EN_COURS: 'en_cours',
  TERMINEE: 'terminee',
  ANNULEE: 'annulee',
});

const STATUTS_INSCRIPTION = Object.freeze({
  ACTIVE: 'active',
  ANNULEE: 'annulee',
  TERMINEE: 'terminee',
});

const NOTE_MIN = 0;
const NOTE_MAX = 20;

module.exports = {
  ROLES,
  COLLECTIONS,
  STATUTS_UTILISATEUR,
  STATUTS_ETUDIANT,
  NIVEAUX_ETUDIANT,
  STATUTS_FORMATION,
  STATUTS_INSCRIPTION,
  NOTE_MIN,
  NOTE_MAX,
};
