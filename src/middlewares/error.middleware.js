const env = require('../config/env');
const AppError = require('../utils/AppError');

/**
 * Middleware centralisé de gestion des erreurs.
 * Formate proprement les erreurs métier, MongoDB (index unique 11000) et techniques.
 */
function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'Une erreur interne est survenue.';

  // Gestion des conflits d'index unique MongoDB (ex: email unique ou inscription en double)
  if (err && err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    const fields = err.keyPattern ? Object.keys(err.keyPattern).join(', ') : 'champ';
    message = `Conflit d'unicité : la valeur pour "${fields}" existe déjà.`;
  }

  // Erreurs JSON malformé envoyé par le client
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Le corps de la requête JSON est malformé.';
  }

  if (statusCode >= 500 && env.isProd) {
    message = 'Erreur serveur interne. Veuillez réessayer plus tard.';
  }

  const response = {
    success: false,
    code,
    message,
  };

  if (err instanceof AppError && err.details) {
    response.details = err.details;
  }

  if (!env.isProd && statusCode >= 500 && err.stack) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

/**
 * Middleware 404 pour les routes inconnues.
 */
function notFoundHandler(req, _res, next) {
  next(new AppError(`Route introuvable : ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

module.exports = {
  errorHandler,
  notFoundHandler,
};
