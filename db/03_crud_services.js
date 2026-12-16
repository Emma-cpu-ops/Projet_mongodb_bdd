// =====================================================================
// 03_crud_services.js
//   PARTIE A : requêtes CRUD + opérateurs exigés par le cahier des charges
//   PARTIE B : fonctions "règles de gestion" (inscription, annulation, note,
//              suppression contrôlée) que le backend (étudiant 2) peut traduire
//              dans son langage en gardant la même logique MongoDB.
// Exécution :  mongosh --file 03_crud_services.js
// Le script travaille sur des données TEMPORAIRES (préfixe "temp.") et les
// supprime à la fin : la base peuplée reste identique.
// =====================================================================
const dbx = db.getSiblingDB("ecole_formation");
const show = (titre, x) => print("\n--- " + titre + "\n" + (typeof x === "string" ? x : JSON.stringify(x)));

// ---------------------------------------------------------------------
// PARTIE A : CRUD et opérateurs
// ---------------------------------------------------------------------
print("################ PARTIE A : CRUD ################");

// A1. Nettoyage d'éventuels restes d'une exécution précédente
dbx.etudiants.deleteMany({ email: /^temp\./ });

// A2. find / findOne
const unEtudiant = dbx.etudiants.findOne({ niveau: "M1" }, { nom: 1, prenom: 1, email: 1 });
show("findOne : un étudiant de niveau M1", unEtudiant);
show("find + tri + limit : 3 étudiants de L3 par ordre alphabétique",
  dbx.etudiants.find({ niveau: "L3" }, { nom: 1, prenom: 1, _id: 0 }).sort({ nom: 1, prenom: 1 }).limit(3).toArray());

// A3. Opérateurs de comparaison : $gt, $gte, $lt, $lte
show("$gt : formations de prix > 600 €", dbx.formations.find({ prix: { $gt: 600 } }, { titre: 1, prix: 1, _id: 0 }).toArray());
show("$gte et $lte : prix entre 400 et 500 €",
  dbx.formations.find({ prix: { $gte: 400, $lte: 500 } }, { titre: 1, prix: 1, _id: 0 }).sort({ prix: 1 }).toArray());
show("$lt : formations de capacité < 20", dbx.formations.countDocuments({ capaciteMax: { $lt: 20 } }));

// A4. $in, $and, $or
show("$in : formations des catégories Langues ou Data & IA",
  dbx.formations.find({ categorie: { $in: ["Langues", "Data & IA"] } }, { titre: 1, categorie: 1, _id: 0 }).limit(4).toArray());
show("$and : formations ouvertes ET de prix <= 500",
  dbx.formations.find({ $and: [{ statut: "ouverte" }, { prix: { $lte: 500 } }] }, { titre: 1, prix: 1, _id: 0 }).limit(4).toArray());
show("$or : étudiants de niveau M1 OU M2 inactifs",
  dbx.etudiants.countDocuments({ $or: [{ niveau: { $in: ["M1", "M2"] } }, { statut: "inactif" }] }));

// A5. Expressions régulières (recherche)
show("regex : étudiants dont le nom commence par 'Du' (insensible à la casse)",
  dbx.etudiants.find({ nom: /^du/i }, { nom: 1, prenom: 1, _id: 0 }).limit(5).toArray());
show("regex : formations dont le titre contient 'mongo'", dbx.formations.find({ titre: /mongo/i }, { titre: 1, _id: 0 }).toArray());
show("$text : recherche plein texte « sécurité web »",
  dbx.formations.find({ $text: { $search: "sécurité web" } }, { titre: 1, score: { $meta: "textScore" }, _id: 0 }).sort({ score: { $meta: "textScore" } }).limit(3).toArray());

// A6. insertOne
const r1 = dbx.etudiants.insertOne({
  nom: "Temporaire", prenom: "Test", email: "temp.un@etu.ecole.fr", niveau: "L1",
  statut: "actif", dateCreation: new Date(), contact: { telephone: "0600000000", ville: "Paris" },
});
show("insertOne : _id créé", r1.insertedId.toString());

// Violation de la règle "email unique" => l'index unique refuse le doublon
try {
  dbx.etudiants.insertOne({ nom: "Doublon", prenom: "Test", email: "temp.un@etu.ecole.fr", niveau: "L1", statut: "actif", dateCreation: new Date() });
} catch (e) { show("insertOne doublon email -> refusé par l'index unique", e.codeName || e.message); }

// Violation du validateur : niveau invalide
try {
  dbx.etudiants.insertOne({ nom: "X", prenom: "Y", email: "temp.deux@etu.ecole.fr", niveau: "Z9", statut: "actif", dateCreation: new Date() });
} catch (e) { show("insertOne niveau invalide -> refusé par $jsonSchema", e.codeName || e.message); }

// Pour tester updateMany / deleteMany, on insère quelques documents de plus
dbx.etudiants.insertMany([
  { nom: "Temporaire", prenom: "Deux", email: "temp.deux@etu.ecole.fr", niveau: "L1", statut: "actif", dateCreation: new Date() },
  { nom: "Temporaire", prenom: "Trois", email: "temp.trois@etu.ecole.fr", niveau: "L1", statut: "actif", dateCreation: new Date() },
]);

// A7. updateOne / updateMany
const u1 = dbx.etudiants.updateOne({ email: "temp.un@etu.ecole.fr" }, { $set: { niveau: "L2", "contact.ville": "Versailles" } });
show("updateOne : modifiés", u1.modifiedCount);
const u2 = dbx.etudiants.updateMany({ email: /^temp\./, niveau: "L1" }, { $set: { niveau: "L3" } });
show("updateMany : modifiés", u2.modifiedCount);

// A8. deleteOne / deleteMany
const d1 = dbx.etudiants.deleteOne({ email: "temp.un@etu.ecole.fr" });
show("deleteOne : supprimés", d1.deletedCount);
const d2 = dbx.etudiants.deleteMany({ email: /^temp\./ });
show("deleteMany : supprimés", d2.deletedCount);

// ---------------------------------------------------------------------
// PARTIE B : fonctions "règles de gestion"
// Chaque fonction retourne { ok: bool, code: string, message: string }
// ---------------------------------------------------------------------
const res = (ok, code, message) => ({ ok, code, message });

/**
 * Inscrire un étudiant à une formation.
 * Règles : pas de doublon (index unique), capacité maximale (réservation atomique),
 *          étudiant actif, formation ouverte ou en cours.
 * La réservation d'une place est un updateOne conditionnel : MongoDB l'exécute de façon
 * atomique, donc deux inscriptions simultanées ne peuvent pas dépasser la capacité.
 */
function inscrireEtudiant(etudiantId, formationId) {
  const etu = dbx.etudiants.findOne({ _id: etudiantId });
  if (!etu) return res(false, "ETUDIANT_INCONNU", "Étudiant introuvable.");
  if (etu.statut !== "actif") return res(false, "ETUDIANT_INACTIF", "Seul un étudiant actif peut s'inscrire.");

  const form = dbx.formations.findOne({ _id: formationId });
  if (!form) return res(false, "FORMATION_INCONNUE", "Formation introuvable.");
  if (!["ouverte", "en_cours"].includes(form.statut)) return res(false, "FORMATION_FERMEE", "Cette formation n'accepte plus d'inscriptions.");

  const existante = dbx.inscriptions.findOne({ etudiantId, formationId });
  if (existante && existante.statut !== "annulee") return res(false, "DEJA_INSCRIT", "Cet étudiant est déjà inscrit à cette formation.");

  // 1) réserver une place (atomique : ne s'applique que s'il reste de la place)
  const reservation = dbx.formations.updateOne(
    { _id: formationId, $expr: { $lt: ["$nbInscrits", "$capaciteMax"] } },
    { $inc: { nbInscrits: 1 } }
  );
  if (reservation.modifiedCount === 0) return res(false, "FORMATION_COMPLETE", "La capacité maximale est atteinte.");

  // 2) créer (ou réactiver) l'inscription ; en cas d'échec, on libère la place
  try {
    if (existante) {
      dbx.inscriptions.updateOne({ _id: existante._id }, { $set: { statut: "active", dateInscription: new Date(), note: null, dateNote: null } });
    } else {
      dbx.inscriptions.insertOne({ etudiantId, formationId, dateInscription: new Date(), statut: "active", note: null, dateNote: null });
    }
  } catch (e) {
    dbx.formations.updateOne({ _id: formationId }, { $inc: { nbInscrits: -1 } });
    return res(false, e.code === 11000 ? "DEJA_INSCRIT" : "ERREUR_BD", e.message);
  }
  return res(true, "OK", "Inscription enregistrée.");
}

/** Annuler une inscription : possible uniquement avant le début de la formation. */
function annulerInscription(etudiantId, formationId) {
  const form = dbx.formations.findOne({ _id: formationId });
  if (!form) return res(false, "FORMATION_INCONNUE", "Formation introuvable.");
  if (form.statut !== "ouverte") return res(false, "ANNULATION_IMPOSSIBLE", "La formation a déjà commencé : annulation impossible.");
  const r = dbx.inscriptions.updateOne({ etudiantId, formationId, statut: "active" }, { $set: { statut: "annulee", note: null, dateNote: null } });
  if (r.modifiedCount === 0) return res(false, "INSCRIPTION_INTROUVABLE", "Aucune inscription active à annuler.");
  dbx.formations.updateOne({ _id: formationId, nbInscrits: { $gt: 0 } }, { $inc: { nbInscrits: -1 } });
  return res(true, "OK", "Inscription annulée.");
}

/** Attribuer / modifier une note : 0..20, uniquement par le formateur responsable, sur un inscrit. */
function attribuerNote(formateurId, etudiantId, formationId, note) {
  if (typeof note !== "number" || isNaN(note) || note < 0 || note > 20) return res(false, "NOTE_INVALIDE", "La note doit être un nombre compris entre 0 et 20.");
  const form = dbx.formations.findOne({ _id: formationId, formateurId });
  if (!form) return res(false, "NON_AUTORISE", "Vous ne pouvez noter que les étudiants de vos propres formations.");
  const r = dbx.inscriptions.updateOne(
    { etudiantId, formationId, statut: { $in: ["active", "terminee"] } },
    { $set: { note: note, dateNote: new Date() } }
  );
  if (r.matchedCount === 0) return res(false, "NON_INSCRIT", "Cet étudiant n'est pas inscrit à cette formation.");
  return res(true, "OK", "Note enregistrée.");
}

/** Suppression contrôlée d'une formation (rôle admin vérifié par le backend). */
function supprimerFormation(formationId) {
  const actives = dbx.inscriptions.countDocuments({ formationId, statut: { $ne: "annulee" } });
  if (actives > 0) return res(false, "INSCRIPTIONS_EXISTANTES", `Suppression refusée : ${actives} inscription(s) non annulée(s). Annulez-les ou archivez la formation.`);
  dbx.inscriptions.deleteMany({ formationId }); // il ne reste que des inscriptions annulées
  dbx.formations.deleteOne({ _id: formationId });
  return res(true, "OK", "Formation supprimée.");
}

/** Suppression d'un étudiant (admin) avec nettoyage de ses inscriptions et de son compte. */
function supprimerEtudiant(etudiantId) {
  dbx.inscriptions.find({ etudiantId, statut: { $ne: "annulee" } }).forEach((i) => {
    dbx.formations.updateOne({ _id: i.formationId, nbInscrits: { $gt: 0 } }, { $inc: { nbInscrits: -1 } });
  });
  dbx.inscriptions.deleteMany({ etudiantId });
  dbx.utilisateurs.deleteOne({ role: "etudiant", refId: etudiantId });
  return res(dbx.etudiants.deleteOne({ _id: etudiantId }).deletedCount === 1, "OK", "Étudiant supprimé avec ses inscriptions et son compte.");
}

// ---------------------------------------------------------------------
// PARTIE B : démonstration des règles de gestion
// ---------------------------------------------------------------------
print("\n################ PARTIE B : règles de gestion ################");
const tmp = dbx.etudiants.insertOne({
  nom: "Demo", prenom: "Regles", email: "temp.demo@etu.ecole.fr", niveau: "M1", statut: "actif", dateCreation: new Date(),
}).insertedId;

const formComplete = dbx.formations.findOne({ $expr: { $eq: ["$nbInscrits", "$capaciteMax"] }, statut: "ouverte" });
const formOuverte = dbx.formations.findOne({ statut: "ouverte", $expr: { $lt: ["$nbInscrits", { $subtract: ["$capaciteMax", 3] }] } });
const formEnCours = dbx.formations.findOne({ statut: "en_cours", $expr: { $lt: ["$nbInscrits", { $subtract: ["$capaciteMax", 3] }] } });
const avant = dbx.formations.findOne({ _id: formOuverte._id }).nbInscrits;

show("1. Inscription à une formation COMPLÈTE", inscrireEtudiant(tmp, formComplete._id));
show("2. Inscription à une formation ouverte", inscrireEtudiant(tmp, formOuverte._id));
show("3. Même inscription une 2e fois (doublon)", inscrireEtudiant(tmp, formOuverte._id));
print("   nbInscrits avant/après : " + avant + " -> " + dbx.formations.findOne({ _id: formOuverte._id }).nbInscrits);
show("4. Annulation (formation pas commencée)", annulerInscription(tmp, formOuverte._id));
show("5. Ré-inscription après annulation", inscrireEtudiant(tmp, formOuverte._id));

show("6. Inscription à une formation en cours", inscrireEtudiant(tmp, formEnCours._id));
show("7. Annulation d'une formation commencée", annulerInscription(tmp, formEnCours._id));
show("8. Note 25 (hors 0-20)", attribuerNote(formEnCours.formateurId, tmp, formEnCours._id, 25));
const autreFormateur = dbx.formateurs.findOne({ _id: { $ne: formEnCours.formateurId } })._id;
show("9. Note par un formateur qui n'est PAS responsable", attribuerNote(autreFormateur, tmp, formEnCours._id, 14));
show("10. Note 15,5 par le bon formateur", attribuerNote(formEnCours.formateurId, tmp, formEnCours._id, 15.5));
show("11. Note sur un étudiant non inscrit", attribuerNote(formEnCours.formateurId, new ObjectId(), formEnCours._id, 12));

show("12. Suppression d'une formation qui a des inscriptions", supprimerFormation(formComplete._id));
const fTmp = dbx.formations.insertOne({
  titre: "Formation temporaire", description: "Test", categorie: "Test", prix: 100, dureeHeures: 5, capaciteMax: 5,
  nbInscrits: 0, formateurId: formEnCours.formateurId, dateDebut: new Date(), dateFin: new Date(), statut: "ouverte",
}).insertedId;
show("13. Suppression d'une formation sans inscription", supprimerFormation(fTmp));

// Nettoyage : l'étudiant de démo est supprimé avec ses inscriptions (nbInscrits est remis à jour)
show("14. Nettoyage (supprimerEtudiant)", supprimerEtudiant(tmp));
print("   nbInscrits de la formation ouverte revenu à " + dbx.formations.findOne({ _id: formOuverte._id }).nbInscrits + " (valeur initiale " + avant + ")");
