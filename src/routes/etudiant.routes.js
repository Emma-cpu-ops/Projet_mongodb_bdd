const express = require('express');
const etudiantController = require('../controllers/etudiant.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.get('/', authorize(ROLES.ADMIN, ROLES.FORMATEUR), etudiantController.list);
router.get('/:id', etudiantController.getById);
router.post('/', authorize(ROLES.ADMIN), etudiantController.create);
router.put('/:id', authorize(ROLES.ADMIN), etudiantController.update);
router.delete('/:id', authorize(ROLES.ADMIN), etudiantController.remove);

module.exports = router;
