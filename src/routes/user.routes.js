const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/', userController.list);
router.post('/', userController.create);
router.patch('/:id', userController.updateStatus);
router.delete('/:id', userController.remove);

module.exports = router;
