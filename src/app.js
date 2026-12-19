const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const sanitizeRequest = require('./middlewares/sanitize.middleware');
const { apiLimiter } = require('./middlewares/rateLimit.middleware');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');
const apiRoutes = require('./routes');

const app = express();

// Sécurité HTTP (en-têtes CSP, X-Frame-Options, X-Content-Type-Options, etc.)
app.use(helmet());

// Configuration CORS stricte (autorise l'envoi des cookies httpOnly)
app.use(
  cors({
    origin: env.corsOrigin,
    credentials: true,
  })
);

// Parsing sécurisé des requêtes (limite de taille contre le DoS)
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cookieParser());

// Protection globale contre les injections NoSQL ($gt, $ne, etc.)
app.use(sanitizeRequest);

// Limitation de débit sur l'API
app.use('/api', apiLimiter);

// Dossier statique pour le frontend (Étudiant 3)
app.use(express.static(path.join(__dirname, '..', 'public')));

// Routes API
app.use('/api', apiRoutes);

// Gestion des routes inconnues et des erreurs
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
