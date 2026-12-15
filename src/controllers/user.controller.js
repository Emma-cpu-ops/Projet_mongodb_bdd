const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/user.service');

const list = asyncHandler(async (req, res) => {
  const users = await userService.listUsers(req.query);
  res.status(200).json({ success: true, count: users.length, data: users });
});

const create = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body);
  res.status(201).json({
    success: true,
    message: 'Utilisateur créé avec succès.',
    data: user,
  });
});

const updateStatus = asyncHandler(async (req, res) => {
  const user = await userService.updateUserStatus(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Utilisateur mis à jour avec succès.',
    data: user,
  });
});

const remove = asyncHandler(async (req, res) => {
  await userService.deleteUser(req.params.id, req.user._id);
  res.status(200).json({
    success: true,
    message: 'Utilisateur supprimé avec succès.',
  });
});

module.exports = {
  list,
  create,
  updateStatus,
  remove,
};
