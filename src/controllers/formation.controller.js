const asyncHandler = require('../utils/asyncHandler');
const formationService = require('../services/formation.service');

const list = asyncHandler(async (req, res) => {
  const formations = await formationService.listFormations(req.query);
  res.status(200).json({ success: true, count: formations.length, data: formations });
});

const getById = asyncHandler(async (req, res) => {
  const formation = await formationService.getFormationById(req.params.id);
  res.status(200).json({ success: true, data: formation });
});

const create = asyncHandler(async (req, res) => {
  const formation = await formationService.createFormation(req.body);
  res.status(201).json({
    success: true,
    message: 'Formation créée avec succès.',
    data: formation,
  });
});

const update = asyncHandler(async (req, res) => {
  const formation = await formationService.updateFormation(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Formation modifiée avec succès.',
    data: formation,
  });
});

const remove = asyncHandler(async (req, res) => {
  await formationService.deleteFormation(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Formation supprimée avec succès.',
  });
});

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
};
