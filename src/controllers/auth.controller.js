const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

function setAuthCookie(res, token) {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
  });
}

const register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.register(req.body);
  setAuthCookie(res, token);
  res.status(201).json({
    success: true,
    message: 'Compte créé avec succès.',
    data: { user, token },
  });
});

const login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.login(req.body);
  setAuthCookie(res, token);
  res.status(200).json({
    success: true,
    message: 'Connexion réussie.',
    data: { user, token },
  });
});

const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
  });
  res.status(200).json({
    success: true,
    message: 'Déconnexion réussie.',
  });
});

const me = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user._id, req.body);
  res.status(200).json({
    success: true,
    message: 'Mot de passe modifié avec succès.',
  });
});

module.exports = {
  register,
  login,
  logout,
  me,
  changePassword,
};
