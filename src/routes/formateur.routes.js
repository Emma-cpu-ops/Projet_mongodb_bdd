const express = require('express');
const formateurController = require('../controllers/formateur.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.get('/', formateurController.list);
router.get('/:id', formateurController.getById);
router.post('/', authorize(ROLES.ADMIN), formateurController.create);
router.put('/:id', authorize(ROLES.ADMIN), formateurController.update);
router.delete('/:id', authorize(ROLES.ADMIN), formateurController.remove);

module.exports = router;
