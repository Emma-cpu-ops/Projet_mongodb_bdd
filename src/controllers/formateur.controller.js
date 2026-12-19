const asyncHandler = require('../utils/asyncHandler');
const formateurService = require('../services/formateur.service');

const list = asyncHandler(async (req, res) => {
  const formateurs = await formateurService.listFormateurs(req.query);
  res.status(200).json({ success: true, count: formateurs.length, data: formateurs });
});

const getById = asyncHandler(async (req, res) => {
  const formateur = await formateurService.getFormateurById(req.params.id);
  res.status(200).json({ success: true, data: formateur });
});

const create = asyncHandler(async (req, res) => {
  const formateur = await formateurService.createFormateur(req.body);
  res.status(201).json({
    success: true,
    message: 'Formateur créé avec succès.',
    data: formateur,
  });
});

const update = asyncHandler(async (req, res) => {
  const formateur = await formateurService.updateFormateur(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Formateur modifié avec succès.',
    data: formateur,
  });
});

const remove = asyncHandler(async (req, res) => {
  await formateurService.deleteFormateur(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Formateur supprimé avec succès.',
  });
});

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
};
