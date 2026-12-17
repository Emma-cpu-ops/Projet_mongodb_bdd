// =====================================================================
// 05_index_performance_sans_explain.js : index et analyse de performances
//   VERSION SANS explain() : utilise le profileur MongoDB (system.profile).
//   À utiliser si explain() plante (BSONError: Invalid UTF-8) à cause d'un nom
//   de machine accentué sous Windows. Les chiffres obtenus sont les mêmes.
// Exécution :  mongosh --file 05_index_performance_sans_explain.js
// Prérequis  : 01_schema_indexes.js + 02_seed.js déjà exécutés.
// Deux tests : (1) sur les vraies collections (peu de documents -> écart faible)
//              (2) sur une collection temporaire de 100 000 documents (écart visible)
// =====================================================================
const dbx = db.getSiblingDB("ecole_formation");

// Mesure une requête avec le profileur : on l'active (seuil 0 ms) le temps d'exécuter
// la fonction fn, puis on additionne les opérations "query" et "getmore" de la collection.
function mesure(libelle, collection, fn) {
  dbx.setProfilingLevel(0);
  dbx.system.profile.drop();
  dbx.setProfilingLevel(2, { slowms: 0 });
  fn();
  dbx.setProfilingLevel(0);
  const ns = dbx.getName() + "." + collection;
  const ops = dbx.system.profile.find({ ns: ns, op: { $in: ["query", "getmore"] } }).sort({ ts: 1 }).toArray();
  const premier = ops.find((o) => o.op === "query") || {};
  const plan = String(premier.planSummary || "?");
  return {
    cas: libelle,
    plan: plan.includes("IXSCAN") ? "IXSCAN" : plan.includes("COLLSCAN") ? "COLLSCAN" : plan,
    docsExamines: ops.reduce((n, o) => n + (o.docsExamined || 0), 0),
    clesExaminees: ops.reduce((n, o) => n + (o.keysExamined || 0), 0),
    docsRetournes: ops.reduce((n, o) => n + (o.nreturned || 0), 0),
    tempsMs: ops.reduce((n, o) => n + (o.millis || 0), 0),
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
t1.push(mesure("etudiants par email  - SANS index (COLLSCAN forcé)", "etudiants", () => dbx.etudiants.find({ email: unEmail }).hint({ $natural: 1 }).toArray()));
t1.push(mesure("etudiants par email  - AVEC index unique", "etudiants", () => dbx.etudiants.find({ email: unEmail }).toArray()));
t1.push(mesure("inscriptions d'un étudiant - SANS index", "inscriptions", () => dbx.inscriptions.find({ etudiantId: unEtu }).hint({ $natural: 1 }).toArray()));
t1.push(mesure("inscriptions d'un étudiant - AVEC index composé", "inscriptions", () => dbx.inscriptions.find({ etudiantId: unEtu }).toArray()));
t1.push(mesure("formations d'un formateur - SANS index", "formations", () => dbx.formations.find({ formateurId: unFormateur }).hint({ $natural: 1 }).toArray()));
t1.push(mesure("formations d'un formateur - AVEC index", "formations", () => dbx.formations.find({ formateurId: unFormateur }).toArray()));
t1.push(mesure("étudiants L3 triés par nom - AVEC index {niveau,nom}", "etudiants", () => dbx.etudiants.find({ niveau: "L3" }).sort({ nom: 1 }).toArray()));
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

t2.push(mesure("recherche par etudiantId - SANS index", "bench_inscriptions", () => bench.find({ etudiantId: cible }).toArray()));
bench.createIndex({ etudiantId: 1 });
t2.push(mesure("recherche par etudiantId - AVEC index", "bench_inscriptions", () => bench.find({ etudiantId: cible }).toArray()));

// Index simple vs index composé pour un filtre sur 2 champs
bench.createIndex({ categorie: 1 }, { name: "simple_categorie" });
t2.push(mesure("categorie + fourchette prix - index SIMPLE {categorie}", "bench_inscriptions", () => bench.find({ categorie: "Langues", prix: { $gte: 300, $lte: 320 } }).hint("simple_categorie").toArray()));
bench.createIndex({ categorie: 1, prix: 1 }, { name: "compose_categorie_prix" });
t2.push(mesure("categorie + fourchette prix - index COMPOSÉ {categorie,prix}", "bench_inscriptions", () => bench.find({ categorie: "Langues", prix: { $gte: 300, $lte: 320 } }).hint("compose_categorie_prix").toArray()));
tableau(t2);

bench.drop(); // nettoyage
print("\n(collection de test supprimée)");

print("\nÀ retenir : COLLSCAN lit TOUS les documents ; IXSCAN ne lit que les clés correspondantes.");
print("Un index composé {A, B} sert les requêtes qui filtrent sur A, ou sur A puis B (règle du préfixe).");
