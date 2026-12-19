const asyncHandler = require('../utils/asyncHandler');
const inscriptionService = require('../services/inscription.service');

const list = asyncHandler(async (req, res) => {
  const inscriptions = await inscriptionService.listInscriptions(req.query, req.user);
  res.status(200).json({ success: true, count: inscriptions.length, data: inscriptions });
});

const create = asyncHandler(async (req, res) => {
  const inscription = await inscriptionService.inscrire(req.body, req.user);
  res.status(201).json({
    success: true,
    message: 'Inscription enregistrée avec succès.',
    data: inscription,
  });
});

const cancel = asyncHandler(async (req, res) => {
  const inscription = await inscriptionService.annulerInscription(req.params.id, req.user);
  res.status(200).json({
    success: true,
    message: 'Inscription annulée avec succès.',
    data: inscription,
  });
});

const setNote = asyncHandler(async (req, res) => {
  const inscription = await inscriptionService.attribuerNote(req.params.id, req.body, req.user);
  res.status(200).json({
    success: true,
    message: 'Note enregistrée avec succès.',
    data: inscription,
  });
});

const getMoyenneEtudiant = asyncHandler(async (req, res) => {
  const stats = await inscriptionService.getMoyenneEtudiant(req.params.etudiantId, req.user);
  res.status(200).json({ success: true, data: stats });
});

module.exports = {
  list,
  create,
  cancel,
  setNote,
  getMoyenneEtudiant,
};
