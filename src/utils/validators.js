const AppError = require('./AppError');
const { sanitizeString, toObjectId } = require('./security');
const {
  ROLES,
  STATUTS_UTILISATEUR,
  STATUTS_ETUDIANT,
  NIVEAUX_ETUDIANT,
  STATUTS_FORMATION,
  STATUTS_INSCRIPTION,
  NOTE_MIN,
  NOTE_MAX,
} = require('../config/constants');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function assertNonEmptyString(value, fieldName, { min = 1, max = 255, escape = true } = {}) {
  if (typeof value !== 'string') {
    throw new AppError(`Le champ "${fieldName}" doit être une chaîne de caractères.`, 400, 'VALIDATION_ERROR');
  }
  const cleaned = sanitizeString(value, { escape });
  if (cleaned.length < min || cleaned.length > max) {
    throw new AppError(
      `Le champ "${fieldName}" doit contenir entre ${min} et ${max} caractères.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return cleaned;
}

function validateEmail(email) {
  if (typeof email !== 'string') {
    throw new AppError('Email invalide.', 400, 'VALIDATION_ERROR');
  }
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalized) || normalized.length > 254) {
    throw new AppError('Format d\'email invalide.', 400, 'VALIDATION_ERROR');
  }
  return normalized;
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new AppError(
      'Le mot de passe doit contenir entre 8 et 128 caractères.',
      400,
      'VALIDATION_ERROR'
    );
  }
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  if (!hasLetter || !hasDigit) {
    throw new AppError(
      'Le mot de passe doit contenir au moins une lettre et un chiffre.',
      400,
      'VALIDATION_ERROR'
    );
  }
  return password;
}

function validateEnum(value, allowedValues, fieldName) {
  if (!Object.values(allowedValues).includes(value)) {
    throw new AppError(
      `Valeur invalide pour "${fieldName}". Valeurs autorisées : ${Object.values(allowedValues).join(', ')}.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return value;
}

function validateNumber(value, fieldName, { min = -Infinity, max = Infinity, integer = false } = {}) {
  const num = Number(value);
  if (value === '' || value === null || value === undefined || Number.isNaN(num) || !Number.isFinite(num)) {
    throw new AppError(`Le champ "${fieldName}" doit être un nombre valide.`, 400, 'VALIDATION_ERROR');
  }
  if (integer && !Number.isInteger(num)) {
    throw new AppError(`Le champ "${fieldName}" doit être un entier.`, 400, 'VALIDATION_ERROR');
  }
  if (num < min || num > max) {
    throw new AppError(
      `Le champ "${fieldName}" doit être compris entre ${min} et ${max}.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return num;
}

function validateDate(value, fieldName) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`Le champ "${fieldName}" doit être une date valide.`, 400, 'VALIDATION_ERROR');
  }
  return date;
}

function validateNote(note) {
  return validateNumber(note, 'note', { min: NOTE_MIN, max: NOTE_MAX });
}

function validateEtudiantPayload(body, { partial = false } = {}) {
  const data = {};
  if (!partial || body.nom !== undefined) {
    data.nom = assertNonEmptyString(body.nom, 'nom', { min: 2, max: 100 });
  }
  if (!partial || body.prenom !== undefined) {
    data.prenom = assertNonEmptyString(body.prenom, 'prenom', { min: 2, max: 100 });
  }
  if (!partial || body.email !== undefined) {
    data.email = validateEmail(body.email);
  }
  if (!partial || body.niveau !== undefined) {
    data.niveau = validateEnum(body.niveau, NIVEAUX_ETUDIANT, 'niveau');
  }
  if (body.statut !== undefined) {
    data.statut = validateEnum(body.statut, STATUTS_ETUDIANT, 'statut');
  } else if (!partial) {
    data.statut = STATUTS_ETUDIANT.ACTIF;
  }
  return data;
}

function validateFormateurPayload(body, { partial = false } = {}) {
  const data = {};
  if (!partial || body.nom !== undefined) {
    data.nom = assertNonEmptyString(body.nom, 'nom', { min: 2, max: 100 });
  }
  if (!partial || body.prenom !== undefined) {
    data.prenom = assertNonEmptyString(body.prenom, 'prenom', { min: 2, max: 100 });
  }
  if (!partial || body.email !== undefined) {
    data.email = validateEmail(body.email);
  }
  if (!partial || body.specialite !== undefined) {
    data.specialite = assertNonEmptyString(body.specialite, 'specialite', { min: 2, max: 120 });
  }
  if (body.statut !== undefined) {
    data.statut = validateEnum(body.statut, STATUTS_UTILISATEUR, 'statut');
  } else if (!partial) {
    data.statut = STATUTS_UTILISATEUR.ACTIF;
  }
  return data;
}

function validateFormationPayload(body, { partial = false } = {}) {
  const data = {};
  if (!partial || body.titre !== undefined) {
    data.titre = assertNonEmptyString(body.titre, 'titre', { min: 3, max: 150 });
  }
  if (!partial || body.description !== undefined) {
    data.description = assertNonEmptyString(body.description, 'description', { min: 5, max: 2000 });
  }
  if (!partial || body.categorie !== undefined) {
    data.categorie = assertNonEmptyString(body.categorie, 'categorie', { min: 2, max: 100 });
  }
  if (!partial || body.prix !== undefined) {
    data.prix = validateNumber(body.prix, 'prix', { min: 0, max: 100000 });
  }
  if (!partial || body.dureeHeures !== undefined || body.duree !== undefined) {
    const dureeVal = body.dureeHeures !== undefined ? body.dureeHeures : body.duree;
    data.dureeHeures = validateNumber(dureeVal, 'dureeHeures', { min: 1, max: 5000, integer: true });
  }
  if (!partial || body.capaciteMax !== undefined) {
    data.capaciteMax = validateNumber(body.capaciteMax, 'capaciteMax', { min: 1, max: 1000, integer: true });
  }
  if (!partial || body.formateurId !== undefined) {
    data.formateurId = toObjectId(body.formateurId, 'formateurId');
  }
  if (!partial || body.dateDebut !== undefined) {
    data.dateDebut = validateDate(body.dateDebut, 'dateDebut');
  }
  if (!partial || body.dateFin !== undefined) {
    data.dateFin = validateDate(body.dateFin, 'dateFin');
  }
  if (data.dateDebut && data.dateFin && data.dateFin <= data.dateDebut) {
    throw new AppError('La date de fin doit être postérieure à la date de début.', 400, 'VALIDATION_ERROR');
  }
  if (body.statut !== undefined) {
    data.statut = validateEnum(body.statut, STATUTS_FORMATION, 'statut');
  } else if (!partial) {
    data.statut = STATUTS_FORMATION.OUVERTE;
  }
  return data;
}

function validateUserCreatePayload(body) {
  const email = validateEmail(body.email);
  const password = validatePassword(body.password);
  const role = validateEnum(body.role || ROLES.ETUDIANT, ROLES, 'role');
  const nom = assertNonEmptyString(body.nom, 'nom', { min: 2, max: 100 });
  const prenom = assertNonEmptyString(body.prenom, 'prenom', { min: 2, max: 100 });

  const data = {
    email,
    password,
    role,
    nom,
    prenom,
    statut: body.statut ? validateEnum(body.statut, STATUTS_UTILISATEUR, 'statut') : STATUTS_UTILISATEUR.ACTIF,
  };

  if (body.refId !== undefined && body.refId !== null) {
    data.refId = toObjectId(body.refId, 'refId');
  }

  return data;
}

module.exports = {
  assertNonEmptyString,
  validateEmail,
  validatePassword,
  validateEnum,
  validateNumber,
  validateDate,
  validateNote,
  validateEtudiantPayload,
  validateFormateurPayload,
  validateFormationPayload,
  validateUserCreatePayload,
  STATUTS_INSCRIPTION,
};
