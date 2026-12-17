// =====================================================================
// 06_verification.js : contrôle d'intégrité des données peuplées
// Exécution :  mongosh --file 06_verification.js
// Doit afficher uniquement des "OK". Utile avant la soutenance.
// =====================================================================
const dbx = db.getSiblingDB("ecole_formation");
let erreurs = 0;
function verif(libelle, condition) { print((condition ? "  OK   " : "  ECHEC ") + libelle); if (!condition) erreurs++; }

print("== Volumes minimum du cahier des charges");
verif("au moins 100 étudiants", dbx.etudiants.countDocuments() >= 100);
verif("au moins 20 formateurs", dbx.formateurs.countDocuments() >= 20);
verif("au moins 30 formations", dbx.formations.countDocuments() >= 30);
verif("au moins 200 inscriptions", dbx.inscriptions.countDocuments() >= 200);
verif("plusieurs rôles d'utilisateurs", dbx.utilisateurs.distinct("role").length === 3);

print("== Règles de gestion");
verif("aucune formation ne dépasse sa capacité", dbx.formations.countDocuments({ $expr: { $gt: ["$nbInscrits", "$capaciteMax"] } }) === 0);
verif("nbInscrits = nombre d'inscriptions non annulées (pour chaque formation)",
  dbx.formations.aggregate([
    { $lookup: { from: "inscriptions", let: { f: "$_id" }, pipeline: [{ $match: { $expr: { $and: [{ $eq: ["$formationId", "$$f"] }, { $ne: ["$statut", "annulee"] }] } } }, { $count: "n" }], as: "c" } },
    { $project: { reel: { $ifNull: [{ $arrayElemAt: ["$c.n", 0] }, 0] }, nbInscrits: 1 } },
    { $match: { $expr: { $ne: ["$reel", "$nbInscrits"] } } },
  ]).toArray().length === 0);
verif("aucun doublon (étudiant, formation)",
  dbx.inscriptions.aggregate([{ $group: { _id: { e: "$etudiantId", f: "$formationId" }, n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }]).toArray().length === 0);
verif("toutes les notes sont entre 0 et 20", dbx.inscriptions.countDocuments({ note: { $type: "number", $not: { $gte: 0, $lte: 20 } } }) === 0);
verif("aucune note sur une inscription annulée", dbx.inscriptions.countDocuments({ statut: "annulee", note: { $ne: null } }) === 0);

print("== Intégrité référentielle");
verif("chaque inscription pointe vers un étudiant existant",
  dbx.inscriptions.aggregate([{ $lookup: { from: "etudiants", localField: "etudiantId", foreignField: "_id", as: "x" } }, { $match: { x: { $size: 0 } } }]).toArray().length === 0);
verif("chaque inscription pointe vers une formation existante",
  dbx.inscriptions.aggregate([{ $lookup: { from: "formations", localField: "formationId", foreignField: "_id", as: "x" } }, { $match: { x: { $size: 0 } } }]).toArray().length === 0);
verif("chaque formation a un formateur existant",
  dbx.formations.aggregate([{ $lookup: { from: "formateurs", localField: "formateurId", foreignField: "_id", as: "x" } }, { $match: { x: { $size: 0 } } }]).toArray().length === 0);

print("== Index");
const nomsIndex = (c) => dbx.getCollection(c).getIndexes().map((i) => i.name);
verif("index unique email étudiants", dbx.etudiants.getIndexes().some((i) => i.unique && i.key.email === 1));
verif("index unique email formateurs", dbx.formateurs.getIndexes().some((i) => i.unique && i.key.email === 1));
verif("index sur formations", nomsIndex("formations").length > 1);
verif("index sur inscriptions", nomsIndex("inscriptions").length > 1);
verif("au moins un index composé", ["etudiants", "formations", "inscriptions"].some((c) => dbx.getCollection(c).getIndexes().some((i) => Object.keys(i.key).length > 1 && !i.textIndexVersion)));

print(erreurs === 0 ? "\nTOUT EST CONFORME." : "\n" + erreurs + " point(s) à corriger.");
