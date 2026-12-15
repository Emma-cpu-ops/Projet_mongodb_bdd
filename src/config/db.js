const { MongoClient } = require('mongodb');
const env = require('./env');

let client = null;
let dbInstance = null;

/**
 * Établit la connexion à MongoDB et retourne l'instance de base de données.
 * Réutilise la connexion existante (pattern Singleton).
 */
async function connectDb(uri = env.mongodbUri, dbName = env.mongodbDbName) {
  if (dbInstance) {
    return dbInstance;
  }

  client = new MongoClient(uri);
  await client.connect();
  dbInstance = client.db(dbName);
  return dbInstance;
}

/**
 * Retourne l'instance de base de données active.
 * @throws {Error} Si la connexion n'a pas encore été initialisée.
 */
function getDb() {
  if (!dbInstance) {
    throw new Error('Base de données non initialisée. Appelez connectDb() au démarrage.');
  }
  return dbInstance;
}

/**
 * Raccourci pour récupérer une collection MongoDB.
 * @param {string} name Nom de la collection (voir constants.COLLECTIONS)
 */
function getCollection(name) {
  return getDb().collection(name);
}

/**
 * Permet d'injecter une instance de base (utile pour les tests unitaires/intégration).
 */
function setDb(customDb) {
  dbInstance = customDb;
}

/**
 * Ferme proprement la connexion MongoDB.
 */
async function closeDb() {
  if (client) {
    await client.close();
    client = null;
  }
  dbInstance = null;
}

module.exports = {
  connectDb,
  getDb,
  getCollection,
  setDb,
  closeDb,
};
