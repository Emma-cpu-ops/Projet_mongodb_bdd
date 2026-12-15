const AppError = require('../utils/AppError');

/**
 * Contrôle d'accès basé sur les rôles (RBAC).
 * @param  {...string} allowedRoles Rôles autorisés (ex: ROLES.ADMIN, ROLES.FORMATEUR)
 */
function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentification requise.', 401, 'UNAUTHORIZED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'Accès refusé : vous n\'avez pas les permissions nécessaires pour cette action.',
          403,
          'FORBIDDEN'
        )
      );
    }

    return next();
  };
}

module.exports = {
  authorize,
};
