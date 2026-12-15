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

const STATUTS_FORMATION = Object.freeze({
  OUVERTE: 'ouverte',
  FERMEE: 'fermee',
  TERMINEE: 'terminee',
  ANNULEE: 'annulee',
});

const STATUTS_INSCRIPTION = Object.freeze({
  INSCRIT: 'inscrit',
  EN_COURS: 'en_cours',
  TERMINE: 'termine',
  ANNULE: 'annule',
});

const NOTE_MIN = 0;
const NOTE_MAX = 20;

module.exports = {
  ROLES,
  COLLECTIONS,
  STATUTS_UTILISATEUR,
  STATUTS_FORMATION,
  STATUTS_INSCRIPTION,
  NOTE_MIN,
  NOTE_MAX,
};
