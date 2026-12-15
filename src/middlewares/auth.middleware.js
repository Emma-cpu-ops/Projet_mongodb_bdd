const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { COLLECTIONS, STATUTS_UTILISATEUR } = require('../config/constants');
const { getCollection } = require('../config/db');
const { toObjectId } = require('../utils/security');

/**
 * Extrait le jeton JWT depuis le cookie httpOnly ou le header Authorization: Bearer <token>.
 */
function extractToken(req) {
  if (req.cookies && req.cookies[env.cookieName]) {
    return req.cookies[env.cookieName];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

/**
 * Middleware de protection des routes privées.
 * Vérifie la validité du JWT et charge l'utilisateur actif dans req.user.
 */
async function authenticate(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError('Authentification requise. Veuillez vous connecter.', 401, 'UNAUTHORIZED');
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new AppError('Session expirée. Veuillez vous reconnecter.', 401, 'TOKEN_EXPIRED');
      }
      throw new AppError('Jeton d\'authentification invalide.', 401, 'INVALID_TOKEN');
    }

    const userId = toObjectId(payload.sub, 'sub');
    const user = await getCollection(COLLECTIONS.UTILISATEURS).findOne(
      { _id: userId },
      { projection: { passwordHash: 0 } }
    );

    if (!user) {
      throw new AppError('Compte utilisateur introuvable.', 401, 'UNAUTHORIZED');
    }

    if (user.statut !== STATUTS_UTILISATEUR.ACTIF) {
      throw new AppError('Votre compte est désactivé. Contactez un administrateur.', 403, 'ACCOUNT_DISABLED');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  authenticate,
  extractToken,
};
