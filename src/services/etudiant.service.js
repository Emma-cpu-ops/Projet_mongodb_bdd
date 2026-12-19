const { getCollection } = require('../config/db');
const { COLLECTIONS, ROLES, STATUTS_ETUDIANT, NIVEAUX_ETUDIANT } = require('../config/constants');
const AppError = require('../utils/AppError');
const { toObjectId, sanitizeString } = require('../utils/security');
const { validateEtudiantPayload, validateEnum } = require('../utils/validators');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listEtudiants(query = {}) {
  const filter = {};

  if (query.niveau) {
    filter.niveau = validateEnum(query.niveau, NIVEAUX_ETUDIANT, 'niveau');
  }
  if (query.statut) {
    filter.statut = validateEnum(query.statut, STATUTS_ETUDIANT, 'statut');
  }
  if (query.q) {
    const regex = new RegExp(escapeRegex(sanitizeString(query.q, { escape: false })), 'i');
    filter.$or = [{ nom: regex }, { prenom: regex }, { email: regex }];
  }

  return getCollection(COLLECTIONS.ETUDIANTS)
    .find(filter)
    .sort({ dateCreation: -1 })
    .toArray();
}

async function getEtudiantById(id, currentUser) {
  const etudiantId = toObjectId(id, 'id');

  // Règle de gestion : un étudiant ne peut consulter que son propre profil
  if (currentUser.role === ROLES.ETUDIANT) {
    if (!currentUser.refId || !etudiantId.equals(currentUser.refId)) {
      throw new AppError('Accès refusé : vous ne pouvez consulter que votre propre profil.', 403, 'FORBIDDEN');
    }
  }

  const etudiant = await getCollection(COLLECTIONS.ETUDIANTS).findOne({ _id: etudiantId });
  if (!etudiant) {
    throw new AppError('Étudiant introuvable.', 404, 'NOT_FOUND');
  }
  return etudiant;
}

async function createEtudiant(body) {
  const data = validateEtudiantPayload(body, { partial: false });
  const col = getCollection(COLLECTIONS.ETUDIANTS);

  // Règle de gestion : email étudiant unique
  const existing = await col.findOne({ email: data.email });
  if (existing) {
    throw new AppError('Un étudiant avec cet email existe déjà.', 409, 'EMAIL_ALREADY_EXISTS');
  }

  const doc = {
    ...data,
    dateCreation: new Date(),
  };

  const result = await col.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

async function updateEtudiant(id, body) {
  const etudiantId = toObjectId(id, 'id');
  const data = validateEtudiantPayload(body, { partial: true });

  if (Object.keys(data).length === 0) {
    throw new AppError('Aucune donnée valide à mettre à jour.', 400, 'VALIDATION_ERROR');
  }

  const col = getCollection(COLLECTIONS.ETUDIANTS);

  if (data.email) {
    const existing = await col.findOne({ email: data.email, _id: { $ne: etudiantId } });
    if (existing) {
      throw new AppError('Cet email est déjà utilisé par un autre étudiant.', 409, 'EMAIL_ALREADY_EXISTS');
    }
  }

  const result = await col.updateOne(
    { _id: etudiantId },
    { $set: { ...data, dateModification: new Date() } }
  );

  if (result.matchedCount === 0) {
    throw new AppError('Étudiant introuvable.', 404, 'NOT_FOUND');
  }

  return col.findOne({ _id: etudiantId });
}

async function deleteEtudiant(id) {
  const etudiantId = toObjectId(id, 'id');
  const col = getCollection(COLLECTIONS.ETUDIANTS);

  const result = await col.deleteOne({ _id: etudiantId });
  if (result.deletedCount === 0) {
    throw new AppError('Étudiant introuvable.', 404, 'NOT_FOUND');
  }

  // Nettoyage des inscriptions associées
  await getCollection(COLLECTIONS.INSCRIPTIONS).deleteMany({ etudiantId });
}

module.exports = {
  listEtudiants,
  getEtudiantById,
  createEtudiant,
  updateEtudiant,
  deleteEtudiant,
};
