const express = require('express');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const etudiantRoutes = require('./etudiant.routes');
const formateurRoutes = require('./formateur.routes');
const formationRoutes = require('./formation.routes');
const inscriptionRoutes = require('./inscription.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'OK',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/etudiants', etudiantRoutes);
router.use('/formateurs', formateurRoutes);
router.use('/formations', formationRoutes);
router.use('/inscriptions', inscriptionRoutes);

module.exports = router;
