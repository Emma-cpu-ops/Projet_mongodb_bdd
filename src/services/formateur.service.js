const { getCollection } = require('../config/db');
const { COLLECTIONS, STATUTS_UTILISATEUR } = require('../config/constants');
const AppError = require('../utils/AppError');
const { toObjectId, sanitizeString } = require('../utils/security');
const { validateFormateurPayload, validateEnum } = require('../utils/validators');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listFormateurs(query = {}) {
  const filter = {};
  if (query.specialite) {
    filter.specialite = sanitizeString(query.specialite);
  }
  if (query.statut) {
    filter.statut = validateEnum(query.statut, STATUTS_UTILISATEUR, 'statut');
  }
  if (query.q) {
    const regex = new RegExp(escapeRegex(sanitizeString(query.q, { escape: false })), 'i');
    filter.$or = [{ nom: regex }, { prenom: regex }, { email: regex }, { specialite: regex }];
  }

  return getCollection(COLLECTIONS.FORMATEURS).find(filter).sort({ nom: 1 }).toArray();
}

async function getFormateurById(id) {
  const formateurId = toObjectId(id, 'id');
  const formateur = await getCollection(COLLECTIONS.FORMATEURS).findOne({ _id: formateurId });
  if (!formateur) {
    throw new AppError('Formateur introuvable.', 404, 'NOT_FOUND');
  }

  const formations = await getCollection(COLLECTIONS.FORMATIONS)
    .find({ formateurId })
    .sort({ dateDebut: -1 })
    .toArray();

  return { ...formateur, formations };
}

async function createFormateur(body) {
  const data = validateFormateurPayload(body, { partial: false });
  const col = getCollection(COLLECTIONS.FORMATEURS);

  // Règle de gestion : email formateur unique
  const existing = await col.findOne({ email: data.email });
  if (existing) {
    throw new AppError('Un formateur avec cet email existe déjà.', 409, 'EMAIL_ALREADY_EXISTS');
  }

  const doc = {
    ...data,
    dateCreation: new Date(),
  };

  const result = await col.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

async function updateFormateur(id, body) {
  const formateurId = toObjectId(id, 'id');
  const data = validateFormateurPayload(body, { partial: true });

  if (Object.keys(data).length === 0) {
    throw new AppError('Aucune donnée valide à mettre à jour.', 400, 'VALIDATION_ERROR');
  }

  const col = getCollection(COLLECTIONS.FORMATEURS);

  if (data.email) {
    const existing = await col.findOne({ email: data.email, _id: { $ne: formateurId } });
    if (existing) {
      throw new AppError('Cet email est déjà utilisé par un autre formateur.', 409, 'EMAIL_ALREADY_EXISTS');
    }
  }

  const result = await col.updateOne(
    { _id: formateurId },
    { $set: { ...data, dateModification: new Date() } }
  );

  if (result.matchedCount === 0) {
    throw new AppError('Formateur introuvable.', 404, 'NOT_FOUND');
  }

  return col.findOne({ _id: formateurId });
}

async function deleteFormateur(id) {
  const formateurId = toObjectId(id, 'id');

  const assignedFormations = await getCollection(COLLECTIONS.FORMATIONS).countDocuments({
    formateurId,
  });
  if (assignedFormations > 0) {
    throw new AppError(
      'Impossible de supprimer ce formateur car il est responsable d\'une ou plusieurs formations.',
      409,
      'FORMATEUR_HAS_FORMATIONS'
    );
  }

  const result = await getCollection(COLLECTIONS.FORMATEURS).deleteOne({ _id: formateurId });
  if (result.deletedCount === 0) {
    throw new AppError('Formateur introuvable.', 404, 'NOT_FOUND');
  }
}

module.exports = {
  listFormateurs,
  getFormateurById,
  createFormateur,
  updateFormateur,
  deleteFormateur,
};
