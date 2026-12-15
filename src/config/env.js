require('dotenv').config();

const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017',
  mongodbDbName: process.env.MONGODB_DB_NAME || 'plateforme_formations',
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_key_a_changer_en_production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  cookieName: process.env.COOKIE_NAME || 'auth_token',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
};

if (env.isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET doit contenir au moins 32 caractères en production.');
}

module.exports = env;
