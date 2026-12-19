const express = require('express');
const inscriptionController = require('../controllers/inscription.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.get('/', inscriptionController.list);
router.post('/', authorize(ROLES.ADMIN, ROLES.ETUDIANT), inscriptionController.create);
router.patch('/:id/annuler', authorize(ROLES.ADMIN, ROLES.ETUDIANT), inscriptionController.cancel);
router.patch('/:id/note', authorize(ROLES.ADMIN, ROLES.FORMATEUR), inscriptionController.setNote);
router.get('/etudiants/:etudiantId/moyenne', inscriptionController.getMoyenneEtudiant);

module.exports = router;
