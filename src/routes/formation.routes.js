const express = require('express');
const formationController = require('../controllers/formation.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.get('/', formationController.list);
router.get('/:id', formationController.getById);
router.post('/', authorize(ROLES.ADMIN), formationController.create);
router.put('/:id', authorize(ROLES.ADMIN), formationController.update);
router.delete('/:id', authorize(ROLES.ADMIN), formationController.remove);

module.exports = router;
