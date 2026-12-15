const bcrypt = require('bcryptjs');
const { getCollection } = require('../config/db');
const { COLLECTIONS, ROLES, STATUTS_UTILISATEUR } = require('../config/constants');
const AppError = require('../utils/AppError');
const { toObjectId } = require('../utils/security');
const { validateUserCreatePayload, validateEnum } = require('../utils/validators');
const { SALT_ROUNDS } = require('./auth.service');

async function listUsers(query = {}) {
  const filter = {};
  if (query.role) {
    filter.role = validateEnum(query.role, ROLES, 'role');
  }
  if (query.statut) {
    filter.statut = validateEnum(query.statut, STATUTS_UTILISATEUR, 'statut');
  }

  return getCollection(COLLECTIONS.UTILISATEURS)
    .find(filter, { projection: { passwordHash: 0 } })
    .sort({ dateCreation: -1 })
    .toArray();
}

async function createUser(body) {
  const data = validateUserCreatePayload(body);
  const usersCol = getCollection(COLLECTIONS.UTILISATEURS);

  const existing = await usersCol.findOne({ email: data.email });
  if (existing) {
    throw new AppError('Un utilisateur avec cet email existe déjà.', 409, 'EMAIL_ALREADY_EXISTS');
  }

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
  const doc = {
    nom: data.nom,
    prenom: data.prenom,
    email: data.email,
    passwordHash,
    role: data.role,
    statut: data.statut,
    dateCreation: new Date(),
  };

  if (data.etudiantId) doc.etudiantId = data.etudiantId;
  if (data.formateurId) doc.formateurId = data.formateurId;

  const result = await usersCol.insertOne(doc);
  const { passwordHash: _removed, ...safeDoc } = doc;
  return { _id: result.insertedId, ...safeDoc };
}

async function updateUserStatus(id, body) {
  const userId = toObjectId(id, 'id');
  const update = { dateModification: new Date() };

  if (body.statut !== undefined) {
    update.statut = validateEnum(body.statut, STATUTS_UTILISATEUR, 'statut');
  }
  if (body.role !== undefined) {
    update.role = validateEnum(body.role, ROLES, 'role');
  }

  const usersCol = getCollection(COLLECTIONS.UTILISATEURS);
  const result = await usersCol.updateOne({ _id: userId }, { $set: update });

  if (result.matchedCount === 0) {
    throw new AppError('Utilisateur introuvable.', 404, 'NOT_FOUND');
  }

  return usersCol.findOne({ _id: userId }, { projection: { passwordHash: 0 } });
}

async function deleteUser(id, currentUserId) {
  const userId = toObjectId(id, 'id');
  if (userId.equals(currentUserId)) {
    throw new AppError('Vous ne pouvez pas supprimer votre propre compte administrateur.', 400, 'SELF_DELETE_FORBIDDEN');
  }

  const result = await getCollection(COLLECTIONS.UTILISATEURS).deleteOne({ _id: userId });
  if (result.deletedCount === 0) {
    throw new AppError('Utilisateur introuvable.', 404, 'NOT_FOUND');
  }
}

module.exports = {
  listUsers,
  createUser,
  updateUserStatus,
  deleteUser,
};
