const { ObjectId } = require('mongodb');
const AppError = require('./AppError');

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '/': '&#x2F;',
};

/**
 * Équivalent JavaScript de htmlspecialchars() en PHP.
 * Neutralise les caractères spéciaux HTML pour prévenir les attaques XSS
 * lorsque des données utilisateur sont stockées ou affichées.
 */
function escapeHtml(value) {
  if (typeof value !== 'string') {
    return value;
  }
  return value.replace(/[&<>"'/]/g, (char) => HTML_ESCAPE_MAP[char]);
}

/**
 * Nettoie une chaîne de caractères (suppression des octets nuls, trim, échappement HTML optionnel).
 */
function sanitizeString(value, { escape = true } = {}) {
  if (typeof value !== 'string') {
    return value;
  }
  const cleaned = value.replace(/\0/g, '').trim();
  return escape ? escapeHtml(cleaned) : cleaned;
}

/**
 * Protection contre les injections NoSQL (ex: { "$ne": null } ou clés contenant "$").
 * Parcours récursivement les objets et tableaux pour supprimer toute clé
 * commençant par "$" ou contenant "." (opérateurs MongoDB).
 */
function sanitizeNoSql(input) {
  if (input === null || input === undefined) {
    return input;
  }

  if (Array.isArray(input)) {
    return input.map((item) => sanitizeNoSql(item));
  }

  if (typeof input === 'object' && !(input instanceof Date) && !(input instanceof ObjectId)) {
    const cleanObj = {};
    for (const [key, val] of Object.entries(input)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      cleanObj[key] = sanitizeNoSql(val);
    }
    return cleanObj;
  }

  return input;
}

/**
 * Vérifie qu'une valeur est un ObjectId MongoDB valide (24 caractères hexadécimaux).
 */
function isValidObjectId(id) {
  if (typeof id !== 'string') {
    return id instanceof ObjectId;
  }
  return /^[a-fA-F0-9]{24}$/.test(id);
}

/**
 * Convertit un identifiant en ObjectId MongoDB ou lève une AppError 400.
 */
function toObjectId(id, label = 'identifiant') {
  if (!isValidObjectId(id)) {
    throw new AppError(`Le paramètre "${label}" n'est pas un ObjectId valide.`, 400, 'INVALID_OBJECT_ID');
  }
  return id instanceof ObjectId ? id : new ObjectId(id);
}

module.exports = {
  escapeHtml,
  sanitizeString,
  sanitizeNoSql,
  isValidObjectId,
  toObjectId,
};
