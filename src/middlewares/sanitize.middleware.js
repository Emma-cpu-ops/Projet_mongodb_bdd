const { sanitizeNoSql } = require('../utils/security');

/**
 * Middleware global anti-injection NoSQL.
 * Nettoie req.body, req.query et req.params pour supprimer toute clé "$" ou ".".
 */
function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeNoSql(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeNoSql(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeNoSql(req.params);
  }
  next();
}

module.exports = sanitizeRequest;
