const asyncHandler = require('../utils/asyncHandler');
const etudiantService = require('../services/etudiant.service');

const list = asyncHandler(async (req, res) => {
  const etudiants = await etudiantService.listEtudiants(req.query);
  res.status(200).json({ success: true, count: etudiants.length, data: etudiants });
});

const getById = asyncHandler(async (req, res) => {
  const etudiant = await etudiantService.getEtudiantById(req.params.id, req.user);
  res.status(200).json({ success: true, data: etudiant });
});

const create = asyncHandler(async (req, res) => {
  const etudiant = await etudiantService.createEtudiant(req.body);
  res.status(201).json({
    success: true,
    message: 'Étudiant créé avec succès.',
    data: etudiant,
  });
});

const update = asyncHandler(async (req, res) => {
  const etudiant = await etudiantService.updateEtudiant(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Étudiant modifié avec succès.',
    data: etudiant,
  });
});

const remove = asyncHandler(async (req, res) => {
  await etudiantService.deleteEtudiant(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Étudiant supprimé avec succès.',
  });
});

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
};
