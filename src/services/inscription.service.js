const { getCollection } = require('../config/db');
const {
  COLLECTIONS,
  ROLES,
  STATUTS_UTILISATEUR,
  STATUTS_FORMATION,
  STATUTS_INSCRIPTION,
} = require('../config/constants');
const AppError = require('../utils/AppError');
const { toObjectId } = require('../utils/security');
const { validateNote, validateEnum } = require('../utils/validators');

/**
 * Inscrit un étudiant à une formation en appliquant toutes les règles de gestion :
 * 1. Un étudiant ne peut inscrire que lui-même ; un admin peut inscrire n'importe quel étudiant.
 * 2. La formation doit exister et être "ouverte".
 * 3. L'étudiant doit exister et être "actif".
 * 4. Un étudiant ne peut pas s'inscrire deux fois à la même formation (hors inscription annulée).
 * 5. Une formation ne peut pas dépasser son nombre maximum de participants (capaciteMax).
 */
async function inscrire(body, currentUser) {
  const formationId = toObjectId(body.formationId, 'formationId');

  let etudiantId;
  if (currentUser.role === ROLES.ETUDIANT) {
    if (!currentUser.refId) {
      throw new AppError('Aucun profil étudiant associé à ce compte.', 403, 'FORBIDDEN');
    }
    if (body.etudiantId && !toObjectId(body.etudiantId, 'etudiantId').equals(currentUser.refId)) {
      throw new AppError('Un étudiant ne peut s\'inscrire que pour lui-même.', 403, 'FORBIDDEN');
    }
    etudiantId = currentUser.refId;
  } else {
    etudiantId = toObjectId(body.etudiantId, 'etudiantId');
  }

  const etudiant = await getCollection(COLLECTIONS.ETUDIANTS).findOne({ _id: etudiantId });
  if (!etudiant) {
    throw new AppError('Étudiant introuvable.', 404, 'ETUDIANT_NOT_FOUND');
  }
  if (etudiant.statut !== STATUTS_UTILISATEUR.ACTIF) {
    throw new AppError('Impossible d\'inscrire un étudiant inactif.', 409, 'ETUDIANT_INACTIF');
  }

  const formation = await getCollection(COLLECTIONS.FORMATIONS).findOne({ _id: formationId });
  if (!formation) {
    throw new AppError('Formation introuvable.', 404, 'FORMATION_NOT_FOUND');
  }
  if (formation.statut !== STATUTS_FORMATION.OUVERTE) {
    throw new AppError(
      `Inscription impossible : la formation a le statut "${formation.statut}".`,
      409,
      'FORMATION_NOT_OPEN'
    );
  }

  const inscriptionsCol = getCollection(COLLECTIONS.INSCRIPTIONS);

  // Règle : pas de double inscription active à la même formation
  const existing = await inscriptionsCol.findOne({
    etudiantId,
    formationId,
    statut: { $ne: STATUTS_INSCRIPTION.ANNULEE },
  });
  if (existing) {
    throw new AppError(
      'Cet étudiant est déjà inscrit à cette formation.',
      409,
      'ALREADY_ENROLLED'
    );
  }

  // Règle : respect de la capacité maximale de la formation
  const activeCount = await inscriptionsCol.countDocuments({
    formationId,
    statut: { $ne: STATUTS_INSCRIPTION.ANNULEE },
  });
  if (activeCount >= formation.capaciteMax) {
    throw new AppError(
      'Inscription impossible : la formation a atteint sa capacité maximale.',
      409,
      'FORMATION_FULL'
    );
  }

  const doc = {
    etudiantId,
    formationId,
    dateInscription: new Date(),
    statut: STATUTS_INSCRIPTION.ACTIVE,
    note: null,
  };

  const result = await inscriptionsCol.insertOne(doc);
  await getCollection(COLLECTIONS.FORMATIONS).updateOne(
    { _id: formationId },
    { $inc: { nbInscrits: 1 } }
  );
  return { _id: result.insertedId, ...doc };
}

/**
 * Liste les inscriptions selon les droits de l'utilisateur connecté :
 * - Étudiant : uniquement ses propres inscriptions et notes.
 * - Formateur : uniquement les inscriptions aux formations qu'il dispense.
 * - Admin : toutes les inscriptions (avec filtres optionnels).
 */
async function listInscriptions(query = {}, currentUser) {
  const filter = {};

  if (query.statut) {
    filter.statut = validateEnum(query.statut, STATUTS_INSCRIPTION, 'statut');
  }
  if (query.formationId) {
    filter.formationId = toObjectId(query.formationId, 'formationId');
  }

  if (currentUser.role === ROLES.ETUDIANT) {
    if (!currentUser.refId) {
      throw new AppError('Aucun profil étudiant associé à ce compte.', 403, 'FORBIDDEN');
    }
    filter.etudiantId = currentUser.refId;
  } else if (currentUser.role === ROLES.FORMATEUR) {
    if (!currentUser.refId) {
      throw new AppError('Aucun profil formateur associé à ce compte.', 403, 'FORBIDDEN');
    }
    const mesFormations = await getCollection(COLLECTIONS.FORMATIONS)
      .find({ formateurId: currentUser.refId }, { projection: { _id: 1 } })
      .toArray();
    const formationIds = mesFormations.map((f) => f._id);

    if (filter.formationId) {
      const ownsFormation = formationIds.some((fid) => fid.equals(filter.formationId));
      if (!ownsFormation) {
        throw new AppError(
          'Accès refusé : vous ne pouvez consulter que les inscriptions de vos propres formations.',
          403,
          'FORBIDDEN'
        );
      }
    } else {
      filter.formationId = { $in: formationIds };
    }
  } else if (query.etudiantId) {
    filter.etudiantId = toObjectId(query.etudiantId, 'etudiantId');
  }

  return getCollection(COLLECTIONS.INSCRIPTIONS)
    .find(filter)
    .sort({ dateInscription: -1 })
    .toArray();
}

/**
 * Annule une inscription :
 * - Un étudiant ne peut annuler que sa propre inscription.
 * - Impossible d'annuler une inscription déjà terminée ou déjà annulée.
 */
async function annulerInscription(id, currentUser) {
  const inscriptionId = toObjectId(id, 'id');
  const inscriptionsCol = getCollection(COLLECTIONS.INSCRIPTIONS);

  const inscription = await inscriptionsCol.findOne({ _id: inscriptionId });
  if (!inscription) {
    throw new AppError('Inscription introuvable.', 404, 'NOT_FOUND');
  }

  if (currentUser.role === ROLES.ETUDIANT) {
    if (!currentUser.refId || !inscription.etudiantId.equals(currentUser.refId)) {
      throw new AppError(
        'Accès refusé : vous ne pouvez annuler que vos propres inscriptions.',
        403,
        'FORBIDDEN'
      );
    }
  }

  if (inscription.statut === STATUTS_INSCRIPTION.ANNULEE) {
    throw new AppError('Cette inscription est déjà annulée.', 409, 'ALREADY_CANCELLED');
  }
  if (inscription.statut === STATUTS_INSCRIPTION.TERMINEE) {
    throw new AppError(
      'Impossible d\'annuler une inscription déjà terminée.',
      409,
      'CANNOT_CANCEL_COMPLETED'
    );
  }

  await inscriptionsCol.updateOne(
    { _id: inscriptionId },
    { $set: { statut: STATUTS_INSCRIPTION.ANNULEE, dateAnnulation: new Date() } }
  );
  await getCollection(COLLECTIONS.FORMATIONS).updateOne(
    { _id: inscription.formationId },
    { $inc: { nbInscrits: -1 } }
  );

  return inscriptionsCol.findOne({ _id: inscriptionId });
}

/**
 * Attribue ou modifie une note :
 * - Note obligatoirement comprise entre 0 et 20.
 * - Un formateur ne peut noter que les étudiants inscrits à SES formations.
 * - Impossible de noter une inscription annulée.
 */
async function attribuerNote(id, body, currentUser) {
  const inscriptionId = toObjectId(id, 'id');
  const note = validateNote(body.note);

  const inscriptionsCol = getCollection(COLLECTIONS.INSCRIPTIONS);
  const inscription = await inscriptionsCol.findOne({ _id: inscriptionId });
  if (!inscription) {
    throw new AppError('Inscription introuvable.', 404, 'NOT_FOUND');
  }

  if (inscription.statut === STATUTS_INSCRIPTION.ANNULEE) {
    throw new AppError(
      'Impossible d\'attribuer une note à une inscription annulée.',
      409,
      'CANNOT_GRADE_CANCELLED'
    );
  }

  if (currentUser.role === ROLES.FORMATEUR) {
    if (!currentUser.refId) {
      throw new AppError('Aucun profil formateur associé à ce compte.', 403, 'FORBIDDEN');
    }
    const formation = await getCollection(COLLECTIONS.FORMATIONS).findOne({
      _id: inscription.formationId,
    });
    if (!formation || !formation.formateurId.equals(currentUser.refId)) {
      throw new AppError(
        'Accès refusé : un formateur ne peut noter que les étudiants inscrits à ses propres formations.',
        403,
        'FORBIDDEN'
      );
    }
  }

  await inscriptionsCol.updateOne(
    { _id: inscriptionId },
    {
      $set: {
        note,
        statut: STATUTS_INSCRIPTION.TERMINEE,
        dateNote: new Date(),
      },
    }
  );

  return inscriptionsCol.findOne({ _id: inscriptionId });
}

/**
 * Calcule la moyenne générale d'un étudiant.
 * Règle : un étudiant ne peut consulter que sa propre moyenne.
 */
async function getMoyenneEtudiant(etudiantIdParam, currentUser) {
  const etudiantId = toObjectId(etudiantIdParam, 'etudiantId');

  if (currentUser.role === ROLES.ETUDIANT) {
    if (!currentUser.refId || !etudiantId.equals(currentUser.refId)) {
      throw new AppError(
        'Accès refusé : vous ne pouvez consulter que votre propre moyenne.',
        403,
        'FORBIDDEN'
      );
    }
  }

  const inscriptions = await getCollection(COLLECTIONS.INSCRIPTIONS)
    .find({
      etudiantId,
      statut: { $ne: STATUTS_INSCRIPTION.ANNULEE },
      note: { $ne: null },
    })
    .toArray();

  if (inscriptions.length === 0) {
    return { etudiantId, moyenne: null, nombreNotes: 0 };
  }

  const somme = inscriptions.reduce((acc, item) => acc + item.note, 0);
  const moyenne = Math.round((somme / inscriptions.length) * 100) / 100;

  return { etudiantId, moyenne, nombreNotes: inscriptions.length };
}

module.exports = {
  inscrire,
  listInscriptions,
  annulerInscription,
  attribuerNote,
  getMoyenneEtudiant,
};
