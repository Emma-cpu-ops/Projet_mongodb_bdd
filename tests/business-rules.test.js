const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { ObjectId } = require('mongodb');

process.env.NODE_ENV = 'test';
const { setDb, getCollection } = require('../src/config/db');
const { COLLECTIONS, ROLES, STATUTS_UTILISATEUR, STATUTS_FORMATION } = require('../src/config/constants');
const { createMockDb } = require('./helpers/mockDb');

const etudiantService = require('../src/services/etudiant.service');
const formateurService = require('../src/services/formateur.service');
const formationService = require('../src/services/formation.service');
const inscriptionService = require('../src/services/inscription.service');

let mockDb;

test.beforeEach(() => {
  mockDb = createMockDb();
  setDb(mockDb);
});

test('Règle : unicité des emails étudiant et formateur', async () => {
  await etudiantService.createEtudiant({
    nom: 'Durand',
    prenom: 'Claire',
    email: 'claire@ecole.fr',
    niveau: 'M1',
  });

  await assert.rejects(
    () =>
      etudiantService.createEtudiant({
        nom: 'Autre',
        prenom: 'Claire',
        email: 'claire@ecole.fr',
        niveau: 'M1',
      }),
    (err) => err.statusCode === 409 && err.code === 'EMAIL_ALREADY_EXISTS'
  );

  await formateurService.createFormateur({
    nom: 'Lemoine',
    prenom: 'Paul',
    email: 'paul@ecole.fr',
    specialite: 'MongoDB',
  });

  await assert.rejects(
    () =>
      formateurService.createFormateur({
        nom: 'Autre',
        prenom: 'Paul',
        email: 'paul@ecole.fr',
        specialite: 'Node.js',
      }),
    (err) => err.statusCode === 409 && err.code === 'EMAIL_ALREADY_EXISTS'
  );
});

test('Règles : pas de double inscription, capacité max respectée, suppression formation contrôlée', async () => {
  const formateur = await formateurService.createFormateur({
    nom: 'Prof',
    prenom: 'Alain',
    email: 'profa@ecole.fr',
    specialite: 'NoSQL',
  });

  const formation = await formationService.createFormation({
    titre: 'MongoDB Avancé',
    description: 'Cours complet sur les agrégations et index',
    categorie: 'Base de données',
    prix: 500,
    duree: 30,
    capaciteMax: 1,
    formateurId: formateur._id.toString(),
    dateDebut: '2026-01-10',
    dateFin: '2026-01-20',
    statut: STATUTS_FORMATION.OUVERTE,
  });

  const etu1 = await etudiantService.createEtudiant({
    nom: 'Etu',
    prenom: 'Un',
    email: 'etu1@ecole.fr',
    niveau: 'M1',
  });
  const etu2 = await etudiantService.createEtudiant({
    nom: 'Etu',
    prenom: 'Deux',
    email: 'etu2@ecole.fr',
    niveau: 'M1',
  });

  const adminUser = { _id: new ObjectId(), role: ROLES.ADMIN };

  // Inscription 1 OK
  const insc1 = await inscriptionService.inscrire(
    { etudiantId: etu1._id.toString(), formationId: formation._id.toString() },
    adminUser
  );
  assert.ok(insc1._id);

  // Double inscription refusée
  await assert.rejects(
    () =>
      inscriptionService.inscrire(
        { etudiantId: etu1._id.toString(), formationId: formation._id.toString() },
        adminUser
      ),
    (err) => err.statusCode === 409 && err.code === 'ALREADY_ENROLLED'
  );

  // Capacité max (1) atteinte -> inscription 2 refusée
  await assert.rejects(
    () =>
      inscriptionService.inscrire(
        { etudiantId: etu2._id.toString(), formationId: formation._id.toString() },
        adminUser
      ),
    (err) => err.statusCode === 409 && err.code === 'FORMATION_FULL'
  );

  // Suppression d'une formation avec inscriptions actives -> refusée
  await assert.rejects(
    () => formationService.deleteFormation(formation._id.toString()),
    (err) => err.statusCode === 409 && err.code === 'FORMATION_HAS_INSCRIPTIONS'
  );

  // Après annulation de l'inscription, la suppression devient possible
  await inscriptionService.annulerInscription(insc1._id.toString(), adminUser);
  await formationService.deleteFormation(formation._id.toString());
  const deleted = await getCollection(COLLECTIONS.FORMATIONS).findOne({ _id: formation._id });
  assert.equal(deleted, null);
});

test('Règles : notation [0..20] par formateur propriétaire uniquement & confidentialité notes étudiant', async () => {
  const formateur1 = await formateurService.createFormateur({
    nom: 'Form',
    prenom: 'Jean',
    email: 'f1@ecole.fr',
    specialite: 'JS',
  });
  const formateur2 = await formateurService.createFormateur({
    nom: 'Form',
    prenom: 'Marc',
    email: 'f2@ecole.fr',
    specialite: 'Python',
  });

  const formation = await formationService.createFormation({
    titre: 'Node.js Sécurisé',
    description: 'Architecture Express et sécurité',
    categorie: 'Web',
    prix: 400,
    duree: 20,
    capaciteMax: 10,
    formateurId: formateur1._id.toString(),
    dateDebut: '2026-02-01',
    dateFin: '2026-02-10',
  });

  const etu1 = await etudiantService.createEtudiant({
    nom: 'Etu',
    prenom: 'Luc',
    email: 'e1@ecole.fr',
    niveau: 'M1',
  });
  const etu2 = await etudiantService.createEtudiant({
    nom: 'Etu',
    prenom: 'Lea',
    email: 'e2@ecole.fr',
    niveau: 'M1',
  });

  const userEtu1 = { _id: new ObjectId(), role: ROLES.ETUDIANT, etudiantId: etu1._id };
  const userEtu2 = { _id: new ObjectId(), role: ROLES.ETUDIANT, etudiantId: etu2._id };
  const userForm1 = { _id: new ObjectId(), role: ROLES.FORMATEUR, formateurId: formateur1._id };
  const userForm2 = { _id: new ObjectId(), role: ROLES.FORMATEUR, formateurId: formateur2._id };

  const insc = await inscriptionService.inscrire(
    { formationId: formation._id.toString() },
    userEtu1
  );

  // Formateur 2 (non responsable de cette formation) ne peut pas noter -> 403
  await assert.rejects(
    () => inscriptionService.attribuerNote(insc._id.toString(), { note: 16 }, userForm2),
    (err) => err.statusCode === 403
  );

  // Note hors bornes (> 20) -> 400
  await assert.rejects(
    () => inscriptionService.attribuerNote(insc._id.toString(), { note: 25 }, userForm1),
    (err) => err.statusCode === 400
  );

  // Formateur 1 note avec 17.5 -> OK
  const noted = await inscriptionService.attribuerNote(insc._id.toString(), { note: 17.5 }, userForm1);
  assert.equal(noted.note, 17.5);

  // Étudiant 2 ne peut pas consulter la moyenne de l'étudiant 1 -> 403
  await assert.rejects(
    () => inscriptionService.getMoyenneEtudiant(etu1._id.toString(), userEtu2),
    (err) => err.statusCode === 403
  );

  // Étudiant 1 consulte sa propre moyenne -> 17.5
  const moyenne = await inscriptionService.getMoyenneEtudiant(etu1._id.toString(), userEtu1);
  assert.equal(moyenne.moyenne, 17.5);
  assert.equal(moyenne.nombreNotes, 1);
});
