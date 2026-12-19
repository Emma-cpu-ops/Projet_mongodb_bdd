const { getCollection } = require('../config/db');
const { COLLECTIONS, STATUTS_FORMATION, STATUTS_INSCRIPTION } = require('../config/constants');
const AppError = require('../utils/AppError');
const { toObjectId, sanitizeString } = require('../utils/security');
const { validateFormationPayload, validateEnum, validateNumber } = require('../utils/validators');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const ALLOWED_SORT_FIELDS = ['prix', 'dureeHeures', 'dateDebut', 'titre', 'capaciteMax'];

async function listFormations(query = {}) {
  const filter = {};

  if (query.categorie) {
    filter.categorie = sanitizeString(query.categorie);
  }
  if (query.statut) {
    filter.statut = validateEnum(query.statut, STATUTS_FORMATION, 'statut');
  }
  if (query.formateurId) {
    filter.formateurId = toObjectId(query.formateurId, 'formateurId');
  }
  if (query.prixMin !== undefined || query.prixMax !== undefined) {
    filter.prix = {};
    if (query.prixMin !== undefined) {
      filter.prix.$gte = validateNumber(query.prixMin, 'prixMin', { min: 0 });
    }
    if (query.prixMax !== undefined) {
      filter.prix.$lte = validateNumber(query.prixMax, 'prixMax', { min: 0 });
    }
  }
  if (query.q) {
    const regex = new RegExp(escapeRegex(sanitizeString(query.q, { escape: false })), 'i');
    filter.$or = [{ titre: regex }, { description: regex }, { categorie: regex }];
  }

  const sortField = ALLOWED_SORT_FIELDS.includes(query.sortBy) ? query.sortBy : 'dateDebut';
  const sortOrder = query.order === 'desc' ? -1 : 1;

  return getCollection(COLLECTIONS.FORMATIONS)
    .find(filter)
    .sort({ [sortField]: sortOrder })
    .toArray();
}

async function getFormationById(id) {
  const formationId = toObjectId(id, 'id');
  const formation = await getCollection(COLLECTIONS.FORMATIONS).findOne({ _id: formationId });
  if (!formation) {
    throw new AppError('Formation introuvable.', 404, 'NOT_FOUND');
  }
  return formation;
}

async function createFormation(body) {
  const data = validateFormationPayload(body, { partial: false });

  // Vérifier que le formateur responsable existe
  const formateur = await getCollection(COLLECTIONS.FORMATEURS).findOne({ _id: data.formateurId });
  if (!formateur) {
    throw new AppError('Le formateur responsable spécifié est introuvable.', 404, 'FORMATEUR_NOT_FOUND');
  }

  const doc = {
    ...data,
    nbInscrits: 0,
    dateCreation: new Date(),
  };

  const result = await getCollection(COLLECTIONS.FORMATIONS).insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

async function updateFormation(id, body) {
  const formationId = toObjectId(id, 'id');
  const data = validateFormationPayload(body, { partial: true });

  if (Object.keys(data).length === 0) {
    throw new AppError('Aucune donnée valide à mettre à jour.', 400, 'VALIDATION_ERROR');
  }

  if (data.formateurId) {
    const formateur = await getCollection(COLLECTIONS.FORMATEURS).findOne({ _id: data.formateurId });
    if (!formateur) {
      throw new AppError('Le formateur responsable spécifié est introuvable.', 404, 'FORMATEUR_NOT_FOUND');
    }
  }

  const formationsCol = getCollection(COLLECTIONS.FORMATIONS);
  const existing = await formationsCol.findOne({ _id: formationId });
  if (!existing) {
    throw new AppError('Formation introuvable.', 404, 'NOT_FOUND');
  }

  // Vérifier la cohérence des dates si une seule des deux est modifiée
  const newDebut = data.dateDebut || existing.dateDebut;
  const newFin = data.dateFin || existing.dateFin;
  if (newDebut && newFin && newFin <= newDebut) {
    throw new AppError('La date de fin doit être postérieure à la date de début.', 400, 'VALIDATION_ERROR');
  }

  // Vérifier que la nouvelle capacité max ne descend pas sous le nombre d'inscrits actifs
  if (data.capaciteMax !== undefined) {
    const nbInscrits = await getCollection(COLLECTIONS.INSCRIPTIONS).countDocuments({
      formationId,
      statut: { $ne: STATUTS_INSCRIPTION.ANNULEE },
    });
    if (data.capaciteMax < nbInscrits) {
      throw new AppError(
        `La capacité maximale (${data.capaciteMax}) ne peut pas être inférieure au nombre d'inscrits actuels (${nbInscrits}).`,
        409,
        'CAPACITY_CONFLICT'
      );
    }
  }

  await formationsCol.updateOne(
    { _id: formationId },
    { $set: { ...data, dateModification: new Date() } }
  );

  return formationsCol.findOne({ _id: formationId });
}

/**
 * Règle de gestion :
 * - Seul un administrateur peut supprimer une formation (vérifié par le middleware RBAC).
 * - La suppression d'une formation possédant des inscriptions actives doit être contrôlée.
 */
async function deleteFormation(id) {
  const formationId = toObjectId(id, 'id');

  const inscriptionsCount = await getCollection(COLLECTIONS.INSCRIPTIONS).countDocuments({
    formationId,
    statut: { $ne: STATUTS_INSCRIPTION.ANNULEE },
  });

  if (inscriptionsCount > 0) {
    throw new AppError(
      `Suppression refusée : cette formation possède ${inscriptionsCount} inscription(s) active(s). Annulez ou clôturez les inscriptions avant de la supprimer.`,
      409,
      'FORMATION_HAS_INSCRIPTIONS'
    );
  }

  const result = await getCollection(COLLECTIONS.FORMATIONS).deleteOne({ _id: formationId });
  if (result.deletedCount === 0) {
    throw new AppError('Formation introuvable.', 404, 'NOT_FOUND');
  }
}

module.exports = {
  listFormations,
  getFormationById,
  createFormation,
  updateFormation,
  deleteFormation,
};
