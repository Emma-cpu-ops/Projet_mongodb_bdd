// =====================================================================
// 05_index_performance.js : index et analyse de performances
//   explain("executionStats") : COLLSCAN (balayage complet) vs IXSCAN (index)
// Exécution :  mongosh --file 05_index_performance.js
// Prérequis  : 01_schema_indexes.js + 02_seed.js déjà exécutés.
// Deux tests : (1) sur les vraies collections (peu de documents -> écart faible)
//              (2) sur une collection temporaire de 100 000 documents (écart visible)
// =====================================================================
const dbx = db.getSiblingDB("ecole_formation");

// Parcourt l'arbre du plan d'exécution et retourne les étapes rencontrées
function etapes(plan, acc = []) {
  if (!plan || typeof plan !== "object") return acc;
  if (plan.stage) acc.push(plan.stage);
  for (const k of Object.keys(plan)) {
    if (k === "queryPlan" || k === "inputStage" || k === "inputStages" || k === "winningPlan") {
      [].concat(plan[k]).forEach((p) => etapes(p, acc));
    }
  }
  return acc;
}
function resume(libelle, explain) {
  const es = explain.executionStats;
  const plan = explain.queryPlanner.winningPlan;
  const liste = etapes(plan);
  const type = liste.some((x) => x.includes("IXSCAN")) ? "IXSCAN" : liste.includes("COLLSCAN") ? "COLLSCAN" : liste.join(">");
  return {
    cas: libelle,
    plan: type,
    docsExamines: es.totalDocsExamined,
    clesExaminees: es.totalKeysExamined,
    docsRetournes: es.nReturned,
    tempsMs: es.executionTimeMillis,
  };
}
function tableau(lignes) {
  print("\n" + "cas".padEnd(64) + "plan".padEnd(10) + "docsExam.".padEnd(11) + "clésExam.".padEnd(11) + "retournés".padEnd(11) + "ms");
  lignes.forEach((l) => print(l.cas.padEnd(64) + l.plan.padEnd(10) + String(l.docsExamines).padEnd(11) + String(l.clesExaminees).padEnd(11) + String(l.docsRetournes).padEnd(11) + l.tempsMs));
}

// ---------------------------------------------------------------------
// TEST 1 : vraies collections. hint({$natural:1}) force le balayage complet.
// ---------------------------------------------------------------------
print("################ TEST 1 : collections de l'application ################");
const unEtu = dbx.inscriptions.findOne({ statut: "active" }).etudiantId;
const unEmail = dbx.etudiants.findOne().email;
const unFormateur = dbx.formations.findOne().formateurId;
const t1 = [];
t1.push(resume("etudiants par email  - SANS index (COLLSCAN forcé)", dbx.etudiants.find({ email: unEmail }).hint({ $natural: 1 }).explain("executionStats")));
t1.push(resume("etudiants par email  - AVEC index unique", dbx.etudiants.find({ email: unEmail }).explain("executionStats")));
t1.push(resume("inscriptions d'un étudiant - SANS index", dbx.inscriptions.find({ etudiantId: unEtu }).hint({ $natural: 1 }).explain("executionStats")));
t1.push(resume("inscriptions d'un étudiant - AVEC index composé", dbx.inscriptions.find({ etudiantId: unEtu }).explain("executionStats")));
t1.push(resume("formations d'un formateur - SANS index", dbx.formations.find({ formateurId: unFormateur }).hint({ $natural: 1 }).explain("executionStats")));
t1.push(resume("formations d'un formateur - AVEC index", dbx.formations.find({ formateurId: unFormateur }).explain("executionStats")));
t1.push(resume("étudiants L3 triés par nom - AVEC index {niveau,nom}", dbx.etudiants.find({ niveau: "L3" }).sort({ nom: 1 }).explain("executionStats")));
tableau(t1);

// ---------------------------------------------------------------------
// TEST 2 : 100 000 documents pour rendre la différence mesurable
// ---------------------------------------------------------------------
print("\n################ TEST 2 : collection de test de 100 000 documents ################");
const bench = dbx.bench_inscriptions;
bench.drop();
const idsEtu = Array.from({ length: 5000 }, () => new ObjectId());
const cats = ["Bases de données", "Développement web", "Data & IA", "Réseaux & Sécurité", "Cloud & DevOps", "Langues"];
let lot = [];
for (let i = 0; i < 100000; i++) {
  lot.push({ etudiantId: idsEtu[i % 5000], categorie: cats[i % cats.length], prix: 250 + (i * 7) % 550, note: (i * 13) % 21 });
  if (lot.length === 5000) { bench.insertMany(lot); lot = []; }
}
const cible = idsEtu[1234];
const t2 = [];

t2.push(resume("recherche par etudiantId - SANS index", bench.find({ etudiantId: cible }).explain("executionStats")));
bench.createIndex({ etudiantId: 1 });
t2.push(resume("recherche par etudiantId - AVEC index", bench.find({ etudiantId: cible }).explain("executionStats")));

// Index simple vs index composé pour un filtre sur 2 champs
bench.createIndex({ categorie: 1 }, { name: "simple_categorie" });
t2.push(resume("categorie + fourchette prix - index SIMPLE {categorie}", bench.find({ categorie: "Langues", prix: { $gte: 300, $lte: 320 } }).hint("simple_categorie").explain("executionStats")));
bench.createIndex({ categorie: 1, prix: 1 }, { name: "compose_categorie_prix" });
t2.push(resume("categorie + fourchette prix - index COMPOSÉ {categorie,prix}", bench.find({ categorie: "Langues", prix: { $gte: 300, $lte: 320 } }).hint("compose_categorie_prix").explain("executionStats")));
tableau(t2);

bench.drop(); // nettoyage
print("\n(collection de test supprimée)");

print("\nÀ retenir : COLLSCAN lit TOUS les documents ; IXSCAN ne lit que les clés correspondantes.");
print("Un index composé {A, B} sert les requêtes qui filtrent sur A, ou sur A puis B (règle du préfixe).");
