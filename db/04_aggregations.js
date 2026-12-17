// =====================================================================
// 04_aggregations.js : pipelines d'agrégation + statistiques du tableau de bord
// Exécution :  mongosh --file 04_aggregations.js
// Chaque pipeline est une constante réutilisable par le backend (étudiant 2)
// et par le tableau de bord / graphiques (étudiant 3).
// =====================================================================
const dbx = db.getSiblingDB("ecole_formation");
const show = (titre, x) => print("\n--- " + titre + "\n" + JSON.stringify(x, null, 1));

// ---------------------------------------------------------------------
// S1. Totaux (cartes du tableau de bord)
// ---------------------------------------------------------------------
const totaux = {
  etudiants: dbx.etudiants.countDocuments(),
  formateurs: dbx.formateurs.countDocuments(),
  formations: dbx.formations.countDocuments(),
  inscriptions: dbx.inscriptions.countDocuments({ statut: { $ne: "annulee" } }),
};
show("S1. Totaux (inscriptions = non annulées)", totaux);

// ---------------------------------------------------------------------
// S2. Nombre d'inscriptions par formation  [GRAPHIQUE 1 : barres]
//     $match -> $group -> $lookup -> $unwind -> $project -> $sort
// ---------------------------------------------------------------------
const pipelineInscriptionsParFormation = [
  { $match: { statut: { $ne: "annulee" } } },
  { $group: { _id: "$formationId", nbInscriptions: { $sum: 1 } } },
  { $lookup: { from: "formations", localField: "_id", foreignField: "_id", as: "formation" } },
  { $unwind: "$formation" },
  { $project: { _id: 0, formationId: "$_id", titre: "$formation.titre", capaciteMax: "$formation.capaciteMax", nbInscriptions: 1 } },
  { $sort: { nbInscriptions: -1, titre: 1 } },
];
show("S2. Inscriptions par formation (5 premières)", dbx.inscriptions.aggregate(pipelineInscriptionsParFormation).toArray().slice(0, 5));

// ---------------------------------------------------------------------
// S3. Nombre de formations par catégorie  [GRAPHIQUE 2 : camembert]
// ---------------------------------------------------------------------
const pipelineFormationsParCategorie = [
  { $group: { _id: "$categorie", nbFormations: { $sum: 1 }, prixMoyen: { $avg: "$prix" } } },
  { $project: { _id: 0, categorie: "$_id", nbFormations: 1, prixMoyen: { $round: ["$prixMoyen", 2] } } },
  { $sort: { nbFormations: -1, categorie: 1 } },
];
show("S3. Formations par catégorie", dbx.formations.aggregate(pipelineFormationsParCategorie).toArray());

// ---------------------------------------------------------------------
// S4. Prix moyen des formations
// ---------------------------------------------------------------------
const pipelinePrixMoyen = [{ $group: { _id: null, prixMoyen: { $avg: "$prix" }, prixMin: { $min: "$prix" }, prixMax: { $max: "$prix" } } },
  { $project: { _id: 0, prixMoyen: { $round: ["$prixMoyen", 2] }, prixMin: 1, prixMax: 1 } }];
show("S4. Prix moyen des formations", dbx.formations.aggregate(pipelinePrixMoyen).toArray()[0]);

// ---------------------------------------------------------------------
// S5. Note moyenne générale (on ignore les inscriptions sans note)
// ---------------------------------------------------------------------
const pipelineNoteMoyenneGenerale = [
  { $match: { note: { $ne: null } } },
  { $group: { _id: null, noteMoyenne: { $avg: "$note" }, nbNotes: { $sum: 1 } } },
  { $project: { _id: 0, noteMoyenne: { $round: ["$noteMoyenne", 2] }, nbNotes: 1 } },
];
show("S5. Note moyenne générale", dbx.inscriptions.aggregate(pipelineNoteMoyenneGenerale).toArray()[0]);

// ---------------------------------------------------------------------
// S6. Top 5 des formations les plus demandées  [GRAPHIQUE 3 : barres horizontales]
// ---------------------------------------------------------------------
const pipelineTop5Formations = [...pipelineInscriptionsParFormation, { $limit: 5 }];
show("S6. Top 5 formations", dbx.inscriptions.aggregate(pipelineTop5Formations).toArray());

// ---------------------------------------------------------------------
// S7. Top 5 des meilleurs étudiants (moyenne des notes, au moins 2 notes)
// ---------------------------------------------------------------------
const pipelineTop5Etudiants = [
  { $match: { note: { $ne: null } } },
  { $group: { _id: "$etudiantId", moyenne: { $avg: "$note" }, nbNotes: { $sum: 1 } } },
  { $match: { nbNotes: { $gte: 2 } } },
  { $sort: { moyenne: -1, nbNotes: -1 } },
  { $limit: 5 },
  { $lookup: { from: "etudiants", localField: "_id", foreignField: "_id", as: "etudiant" } },
  { $unwind: "$etudiant" },
  { $project: { _id: 0, etudiantId: "$_id", nom: "$etudiant.nom", prenom: "$etudiant.prenom", niveau: "$etudiant.niveau", moyenne: { $round: ["$moyenne", 2] }, nbNotes: 1 } },
];
show("S7. Top 5 étudiants", dbx.inscriptions.aggregate(pipelineTop5Etudiants).toArray());

// ---------------------------------------------------------------------
// S8. Taux de remplissage des formations
// ---------------------------------------------------------------------
const pipelineTauxRemplissage = [
  { $project: { _id: 0, titre: 1, nbInscrits: 1, capaciteMax: 1, tauxPourcent: { $round: [{ $multiply: [{ $divide: ["$nbInscrits", "$capaciteMax"] }, 100] }, 0] } } },
  { $sort: { tauxPourcent: -1 } },
  { $limit: 5 },
];
show("S8. Formations les mieux remplies", dbx.formations.aggregate(pipelineTauxRemplissage).toArray());

// ---------------------------------------------------------------------
// S9. Répartition des étudiants par niveau
// ---------------------------------------------------------------------
const pipelineEtudiantsParNiveau = [
  { $group: { _id: "$niveau", nbEtudiants: { $sum: 1 } } },
  { $project: { _id: 0, niveau: "$_id", nbEtudiants: 1 } },
  { $sort: { niveau: 1 } },
];
show("S9. Étudiants par niveau", dbx.etudiants.aggregate(pipelineEtudiantsParNiveau).toArray());

// ---------------------------------------------------------------------
// S10. Évolution des inscriptions par mois
// ---------------------------------------------------------------------
const pipelineInscriptionsParMois = [
  { $match: { statut: { $ne: "annulee" } } },
  { $group: { _id: { annee: { $year: "$dateInscription" }, mois: { $month: "$dateInscription" } }, nb: { $sum: 1 } } },
  { $sort: { "_id.annee": 1, "_id.mois": 1 } },
  { $project: { _id: 0, annee: "$_id.annee", mois: "$_id.mois", nb: 1 } },
];
show("S10. Inscriptions par mois (6 premiers)", dbx.inscriptions.aggregate(pipelineInscriptionsParMois).toArray().slice(0, 6));

// ---------------------------------------------------------------------
// Pipelines paramétrés (appelés avec l'identifiant de l'utilisateur connecté)
// ---------------------------------------------------------------------

/** E1. Relevé de notes d'UN étudiant + moyenne générale : il ne voit que ses propres notes. */
function releveNotesEtudiant(etudiantId) {
  return dbx.inscriptions.aggregate([
    { $match: { etudiantId: etudiantId, statut: { $ne: "annulee" } } },
    { $lookup: { from: "formations", localField: "formationId", foreignField: "_id", as: "formation" } },
    { $unwind: "$formation" },
    { $project: { _id: 0, formation: "$formation.titre", categorie: "$formation.categorie", statut: 1, note: 1 } },
    { $sort: { formation: 1 } },
  ]).toArray();
}
function moyenneEtudiant(etudiantId) {
  const r = dbx.inscriptions.aggregate([
    { $match: { etudiantId: etudiantId, note: { $ne: null } } },
    { $group: { _id: "$etudiantId", moyenne: { $avg: "$note" }, nbNotes: { $sum: 1 } } },
    { $project: { _id: 0, moyenne: { $round: ["$moyenne", 2] }, nbNotes: 1 } },
  ]).toArray();
  return r.length ? r[0] : { moyenne: null, nbNotes: 0 };
}

/** F1. Étudiants inscrits à une formation (liste pour le formateur / l'admin). */
function etudiantsDeLaFormation(formationId) {
  return dbx.inscriptions.aggregate([
    { $match: { formationId: formationId, statut: { $ne: "annulee" } } },
    { $lookup: { from: "etudiants", localField: "etudiantId", foreignField: "_id", as: "etudiant" } },
    { $unwind: "$etudiant" },
    { $project: { _id: 0, etudiantId: 1, nom: "$etudiant.nom", prenom: "$etudiant.prenom", email: "$etudiant.email", niveau: "$etudiant.niveau", note: 1, dateInscription: 1 } },
    { $sort: { nom: 1, prenom: 1 } },
  ]).toArray();
}

/** F2. Formations d'un formateur avec nombre d'inscrits et moyenne de la formation. */
function formationsDuFormateur(formateurId) {
  return dbx.formations.aggregate([
    { $match: { formateurId: formateurId } },
    { $lookup: { from: "inscriptions", let: { fid: "$_id" }, pipeline: [
        { $match: { $expr: { $and: [{ $eq: ["$formationId", "$$fid"] }, { $ne: ["$statut", "annulee"] }] } } },
        { $group: { _id: null, moyenne: { $avg: "$note" } } },
      ], as: "stats" } },
    { $project: { _id: 1, titre: 1, statut: 1, nbInscrits: 1, capaciteMax: 1, moyenneFormation: { $round: [{ $arrayElemAt: ["$stats.moyenne", 0] }, 2] } } },
    { $sort: { titre: 1 } },
  ]).toArray();
}

/** I1. Recherche des formations : texte libre, catégorie, fourchette de prix, tri. */
function rechercherFormations({ q, categorie, prixMin, prixMax, tri } = {}) {
  const filtre = {};
  if (q) filtre.titre = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" }; // échappement = protection contre l'injection regex
  if (categorie) filtre.categorie = categorie;
  if (prixMin != null || prixMax != null) {
    filtre.prix = {};
    if (prixMin != null) filtre.prix.$gte = prixMin;
    if (prixMax != null) filtre.prix.$lte = prixMax;
  }
  const ordre = { prix_asc: { prix: 1 }, prix_desc: { prix: -1 }, date: { dateDebut: 1 } }[tri] || { titre: 1 };
  return dbx.formations.find(filtre).sort(ordre).toArray();
}

// --- Démonstration des fonctions paramétrées ---------------------------------------
const etuNote = dbx.inscriptions.findOne({ note: { $ne: null } }).etudiantId;
show("E1. Relevé de notes d'un étudiant", releveNotesEtudiant(etuNote));
show("E1bis. Sa moyenne générale", moyenneEtudiant(etuNote));
const fo = dbx.formations.findOne({ statut: "en_cours" });
show("F1. Étudiants de la formation « " + fo.titre + " » (3 premiers)", etudiantsDeLaFormation(fo._id).slice(0, 3));
show("F2. Formations du formateur responsable", formationsDuFormateur(fo.formateurId));
show("I1. Recherche : 'sql', prix <= 450, tri prix croissant",
  rechercherFormations({ q: "sql", prixMax: 450, tri: "prix_asc" }).map((f) => ({ titre: f.titre, prix: f.prix })));
show("I1bis. Recherche avec caractères spéciaux ('.*') -> traités comme du texte, aucun résultat",
  rechercherFormations({ q: ".*" }).length);

// ---------------------------------------------------------------------
// Tableau de bord complet en un seul appel (pour le graphique côté interface)
// ---------------------------------------------------------------------
function tableauDeBord() {
  return {
    totaux,
    inscriptionsParFormation: dbx.inscriptions.aggregate(pipelineInscriptionsParFormation).toArray(),
    formationsParCategorie: dbx.formations.aggregate(pipelineFormationsParCategorie).toArray(),
    prix: dbx.formations.aggregate(pipelinePrixMoyen).toArray()[0],
    noteMoyenneGenerale: dbx.inscriptions.aggregate(pipelineNoteMoyenneGenerale).toArray()[0],
    top5Formations: dbx.inscriptions.aggregate(pipelineTop5Formations).toArray(),
    top5Etudiants: dbx.inscriptions.aggregate(pipelineTop5Etudiants).toArray(),
    etudiantsParNiveau: dbx.etudiants.aggregate(pipelineEtudiantsParNiveau).toArray(),
  };
}
const tdb = tableauDeBord();
print("\n=== tableauDeBord() : clés retournées -> " + Object.keys(tdb).join(", "));
