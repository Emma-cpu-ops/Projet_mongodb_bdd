const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getCollection } = require('../config/db');
const { COLLECTIONS, ROLES, STATUTS_UTILISATEUR, NIVEAUX_ETUDIANT } = require('../config/constants');
const AppError = require('../utils/AppError');
const {
  validateEmail,
  validatePassword,
  validateEnum,
  assertNonEmptyString,
} = require('../utils/validators');

const SALT_ROUNDS = 12;

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function sanitizeUserOutput(user) {
  const { motDePasse, ...safeUser } = user;
  return safeUser;
}

/**
 * Inscription publique : crée un compte étudiant sécurisé.
 * Par sécurité, un utilisateur ne peut jamais s'auto-attribuer le rôle admin ou formateur.
 */
async function register(body) {
  const email = validateEmail(body.email);
  const password = validatePassword(body.password);
  const nom = assertNonEmptyString(body.nom, 'nom', { min: 2, max: 100 });
  const prenom = assertNonEmptyString(body.prenom, 'prenom', { min: 2, max: 100 });
  const niveau = body.niveau
    ? validateEnum(body.niveau, NIVEAUX_ETUDIANT, 'niveau')
    : NIVEAUX_ETUDIANT.M1;

  const usersCol = getCollection(COLLECTIONS.UTILISATEURS);
  const etudiantsCol = getCollection(COLLECTIONS.ETUDIANTS);

  const existingUser = await usersCol.findOne({ email });
  if (existingUser) {
    throw new AppError('Un compte avec cet email existe déjà.', 409, 'EMAIL_ALREADY_EXISTS');
  }

  let etudiant = await etudiantsCol.findOne({ email });
  if (!etudiant) {
    const etudiantDoc = {
      nom,
      prenom,
      email,
      niveau,
      statut: STATUTS_UTILISATEUR.ACTIF,
      dateCreation: new Date(),
    };
    const etuResult = await etudiantsCol.insertOne(etudiantDoc);
    etudiant = { _id: etuResult.insertedId, ...etudiantDoc };
  }

  const motDePasse = await bcrypt.hash(password, SALT_ROUNDS);
  const userDoc = {
    nom,
    prenom,
    email,
    motDePasse,
    role: ROLES.ETUDIANT,
    statut: STATUTS_UTILISATEUR.ACTIF,
    refId: etudiant._id,
    dateCreation: new Date(),
  };

  const result = await usersCol.insertOne(userDoc);
  const createdUser = { _id: result.insertedId, ...userDoc };
  const token = signToken(createdUser);

  return {
    user: sanitizeUserOutput(createdUser),
    token,
  };
}

/**
 * Connexion par email et mot de passe.
 */
async function login(body) {
  const email = validateEmail(body.email);
  if (typeof body.password !== 'string' || body.password.length === 0) {
    throw new AppError('Le mot de passe est requis.', 400, 'VALIDATION_ERROR');
  }

  const usersCol = getCollection(COLLECTIONS.UTILISATEURS);
  const user = await usersCol.findOne({ email });

  if (!user) {
    throw new AppError('Identifiants invalides.', 401, 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await bcrypt.compare(body.password, user.motDePasse);
  if (!isPasswordValid) {
    throw new AppError('Identifiants invalides.', 401, 'INVALID_CREDENTIALS');
  }

  if (user.statut !== STATUTS_UTILISATEUR.ACTIF) {
    throw new AppError('Ce compte est désactivé.', 403, 'ACCOUNT_DISABLED');
  }

  await usersCol.updateOne(
    { _id: user._id },
    { $set: { derniereConnexion: new Date() } }
  );

  const token = signToken(user);
  return {
    user: sanitizeUserOutput(user),
    token,
  };
}

/**
 * Modification du mot de passe de l'utilisateur connecté.
 */
async function changePassword(userId, body) {
  if (typeof body.currentPassword !== 'string' || !body.currentPassword) {
    throw new AppError('Le mot de passe actuel est requis.', 400, 'VALIDATION_ERROR');
  }
  const newPassword = validatePassword(body.newPassword);

  const usersCol = getCollection(COLLECTIONS.UTILISATEURS);
  const user = await usersCol.findOne({ _id: userId });
  if (!user) {
    throw new AppError('Utilisateur introuvable.', 404, 'NOT_FOUND');
  }

  const isValid = await bcrypt.compare(body.currentPassword, user.motDePasse);
  if (!isValid) {
    throw new AppError('Le mot de passe actuel est incorrect.', 401, 'INVALID_CREDENTIALS');
  }

  const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await usersCol.updateOne(
    { _id: userId },
    { $set: { motDePasse: newHash, dateModification: new Date() } }
  );
}

module.exports = {
  register,
  login,
  changePassword,
  signToken,
  SALT_ROUNDS,
};
