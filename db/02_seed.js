// =====================================================================
// 02_seed.js : peuplement automatique de la base
//   100 étudiants, 20 formateurs, 30 formations, 250 inscriptions,
//   1 admin + un compte utilisateur par étudiant et par formateur.
// Exécution :  mongosh --file 02_seed.js   (après 01_schema_indexes.js)
// Le générateur est pseudo-aléatoire AVEC graine : mêmes données à chaque exécution.
// =====================================================================
const dbx = db.getSiblingDB("ecole_formation");

// Hashs bcrypt (coût 10, préfixe $2b$, lisibles par PHP password_verify, Node bcrypt, Python bcrypt...)
const HASH_ADMIN = "$2b$10$s9sxwlWyDjviHemQwBfD8u7kx8aZfgtY3V.ngWkjOIcp/ZMJFuo1u"; // Admin123!
const HASH_FORMATEUR = "$2b$10$ZuCetNwsHrvnM7SpRoTrzeFZGCyNEYXhVH0PpRQnD5razMkNrS2BC"; // Formateur123!
const HASH_ETUDIANT = "$2b$10$dShreBjQD.pmpf0LufaOWeC8OvMtQiIgwR9SdK9srPtqKWslUenmq"; // Etudiant123!

// --- Générateur pseudo-aléatoire (mulberry32) ---------------------------------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261215);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1));
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");

// --- Données de base ------------------------------------------------------------
const PRENOMS = ["Lucas","Emma","Hugo","Léa","Louis","Chloé","Nathan","Manon","Jules","Camille","Adam","Inès","Gabriel","Sarah","Arthur","Jade","Théo","Lina","Ethan","Zoé","Raphaël","Yasmine","Mehdi","Amina","Karim","Fatou","Ibrahim","Aïcha","Antoine","Clara","Maxime","Julie","Thomas","Océane","Paul","Laura","Samuel","Nora","Bilal","Salma"];
const NOMS = ["Martin","Bernard","Dubois","Thomas","Robert","Richard","Petit","Durand","Leroy","Moreau","Simon","Laurent","Lefebvre","Michel","Garcia","David","Bertrand","Roux","Vincent","Fournier","Morel","Girard","André","Mercier","Dupont","Lambert","Bonnet","François","Martinez","Legrand","Garnier","Faure","Rousseau","Blanc","Guerin","Muller","Henry","Diallo","Traoré","Benali"];
const VILLES = ["Paris","Les Mureaux","Versailles","Nanterre","Cergy","Saint-Denis","Lyon","Lille","Marseille","Toulouse"];
const NIVEAUX = ["L1", "L2", "L3", "M1", "M2"];
const SPECIALITES = ["Développement web","Bases de données","Intelligence artificielle","Réseaux","Cybersécurité","Gestion de projet","Marketing digital","Langues","Design UX","Cloud & DevOps"];

// 30 formations : [titre, catégorie, prix, durée(h), capacité]
const FORMATIONS = [
  ["MongoDB : des bases à l'agrégation","Bases de données",450,30,6], // petite capacité => sera complète
  ["SQL avancé et optimisation","Bases de données",420,28,25],
  ["Modélisation de données NoSQL","Bases de données",480,24,20],
  ["PostgreSQL pour développeurs","Bases de données",430,26,18],
  ["Développement web avec PHP et Laravel","Développement web",520,40,30],
  ["JavaScript moderne et Node.js","Développement web",500,36,28],
  ["React : créer des interfaces dynamiques","Développement web",540,32,25],
  ["API REST avec Express","Développement web",460,24,22],
  ["Python pour la data","Data & IA",480,30,30],
  ["Machine Learning : introduction","Data & IA",620,40,24],
  ["Deep Learning avec TensorFlow","Data & IA",750,45,20],
  ["Visualisation de données","Data & IA",390,20,26],
  ["Réseaux : TCP/IP et routage","Réseaux & Sécurité",410,28,25],
  ["Cybersécurité : les fondamentaux","Réseaux & Sécurité",560,32,22],
  ["Tests d'intrusion éthiques","Réseaux & Sécurité",780,40,16],
  ["Sécurité des applications web","Réseaux & Sécurité",590,28,20],
  ["Docker et conteneurs","Cloud & DevOps",470,20,24],
  ["CI/CD avec GitLab","Cloud & DevOps",450,18,20],
  ["Cloud AWS : architecture","Cloud & DevOps",690,36,22],
  ["Kubernetes pour débutants","Cloud & DevOps",640,30,18],
  ["Gestion de projet Agile","Gestion & Management",380,21,30],
  ["Management d'équipe","Gestion & Management",440,24,28],
  ["Finance pour non-financiers","Gestion & Management",400,20,30],
  ["Marketing digital et SEO","Marketing & Design",360,20,30],
  ["Community management","Marketing & Design",320,16,30],
  ["Design UX/UI avec Figma","Marketing & Design",490,28,22],
  ["Anglais professionnel","Langues",300,40,30],
  ["Espagnol débutant","Langues",280,36,30],
  ["Communication orale et prise de parole","Langues",330,18,25],
  ["Portfolio et recherche d'emploi","Langues",250,12,30],
];

// --- Nettoyage (on peut relancer le script) -------------------------------------
["utilisateurs", "etudiants", "formateurs", "formations", "inscriptions"].forEach((c) => dbx.getCollection(c).deleteMany({}));

const now = new Date("2026-12-15T09:00:00Z");

// --- 20 formateurs ---------------------------------------------------------------
const formateurs = [];
for (let i = 0; i < 20; i++) {
  const prenom = PRENOMS[(i * 2) % PRENOMS.length];
  const nom = NOMS[(i * 3 + 1) % NOMS.length];
  formateurs.push({
    _id: new ObjectId(),
    nom, prenom,
    email: `${slug(prenom)}.${slug(nom)}.f${i + 1}@ecole.fr`,
    specialite: SPECIALITES[i % SPECIALITES.length],
    statut: i === 19 ? "inactif" : "actif",
  });
}
dbx.formateurs.insertMany(formateurs);

// --- 100 étudiants ---------------------------------------------------------------
const etudiants = [];
for (let i = 0; i < 100; i++) {
  const prenom = pick(PRENOMS);
  const nom = pick(NOMS);
  etudiants.push({
    _id: new ObjectId(),
    nom, prenom,
    email: `${slug(prenom)}.${slug(nom)}.e${i + 1}@etu.ecole.fr`,
    niveau: pick(NIVEAUX),
    statut: rand() < 0.9 ? "actif" : pick(["inactif", "diplome"]),
    dateCreation: new Date(now.getTime() - randInt(10, 700) * 86400000),
    contact: { telephone: "06" + String(randInt(10000000, 99999999)), ville: pick(VILLES) },
  });
}
dbx.etudiants.insertMany(etudiants);

// --- 30 formations (statut selon les dates par rapport au 15/12/2026) -------------
const formations = FORMATIONS.map((f, i) => {
  let debut, fin, statut;
  if (i === 0) { debut = new Date(Date.UTC(2027, 1, 2)); statut = "ouverte"; } // formation complète (démo règle de capacité)
  else if (i % 3 === 0) { debut = new Date(Date.UTC(2026, randInt(0, 5), randInt(1, 28))); statut = "terminee"; }
  else if (i % 3 === 1) { debut = new Date(now.getTime() - randInt(20, 60) * 86400000); statut = "en_cours"; }
  else { debut = new Date(Date.UTC(2027, randInt(0, 3), randInt(1, 28))); statut = "ouverte"; }
  fin = statut === "en_cours"
    ? new Date(now.getTime() + randInt(15, 90) * 86400000)
    : new Date(debut.getTime() + Math.ceil(f[3] / 6) * 7 * 86400000);
  return {
    _id: new ObjectId(),
    titre: f[0],
    description: `Formation « ${f[0]} » : ${f[3]} heures de cours et de travaux pratiques en catégorie ${f[1]}.`,
    categorie: f[1],
    prix: f[2],
    dureeHeures: f[3],
    capaciteMax: f[4],
    nbInscrits: 0, // recalculé plus bas
    formateurId: formateurs[i % 19]._id, // le formateur n°20 (inactif) n'a pas de formation
    dateDebut: debut,
    dateFin: fin,
    statut: statut,
    tags: [f[1].split(" ")[0].toLowerCase()],
  };
});
dbx.formations.insertMany(formations);

// --- 250 inscriptions -------------------------------------------------------------
const TOTAL_INSCRIPTIONS = 250;
const paires = new Set();
const inscriptions = [];
const occupees = {}; // formationId -> places occupées (non annulées)
formations.forEach((f) => (occupees[f._id.toString()] = 0));

function ajouter(etu, form) {
  const cle = etu._id.toString() + "|" + form._id.toString();
  if (paires.has(cle)) return false;
  const annulee = rand() < 0.08;
  if (!annulee && occupees[form._id.toString()] >= form.capaciteMax) return false; // respect de la capacité
  paires.add(cle);
  const statut = annulee ? "annulee" : form.statut === "terminee" ? "terminee" : "active";
  // Notes : uniquement pour les formations commencées, et pour ~65% des inscrits non annulés
  let note = null, dateNote = null;
  if (!annulee && form.statut !== "ouverte" && rand() < 0.65) {
    note = Math.round((6 + rand() * 12) * 2) / 2; // de 6 à 18 par pas de 0,5
    dateNote = new Date(Math.min(form.dateFin.getTime(), now.getTime()));
  }
  if (!annulee) occupees[form._id.toString()]++;
  inscriptions.push({
    _id: new ObjectId(),
    etudiantId: etu._id,
    formationId: form._id,
    dateInscription: new Date(form.dateDebut.getTime() - randInt(5, 60) * 86400000),
    statut, note, dateNote,
  });
  return true;
}

// 1re passe : chaque formation reçoit quelques inscrits (la 1re est remplie à 100%)
formations.forEach((form, i) => {
  const cible = i === 0 ? form.capaciteMax : Math.min(form.capaciteMax, 4 + (i % 4));
  let n = 0;
  while (n < cible) { if (ajouter(pick(etudiants), form)) n++; }
});
// 2e passe : on complète jusqu'à 250
let garde = 0;
while (inscriptions.length < TOTAL_INSCRIPTIONS && garde++ < 100000) ajouter(pick(etudiants), pick(formations));

dbx.inscriptions.insertMany(inscriptions);

// nbInscrits = places occupées (dénormalisation maîtrisée, utile pour le contrôle de capacité)
formations.forEach((f) => dbx.formations.updateOne({ _id: f._id }, { $set: { nbInscrits: occupees[f._id.toString()] } }));

// --- Comptes utilisateurs ----------------------------------------------------------
const utilisateurs = [
  { email: "admin@ecole.fr", motDePasse: HASH_ADMIN, role: "admin", refId: null, statut: "actif", dateCreation: now, derniereConnexion: null },
];
formateurs.forEach((f) => utilisateurs.push({ email: f.email, motDePasse: HASH_FORMATEUR, role: "formateur", refId: f._id, statut: f.statut, dateCreation: now, derniereConnexion: null }));
etudiants.forEach((e) => utilisateurs.push({ email: e.email, motDePasse: HASH_ETUDIANT, role: "etudiant", refId: e._id, statut: e.statut === "inactif" ? "inactif" : "actif", dateCreation: e.dateCreation, derniereConnexion: null }));
dbx.utilisateurs.insertMany(utilisateurs);

// --- Résumé ----------------------------------------------------------------------------
print("=== Peuplement terminé ===");
["utilisateurs", "etudiants", "formateurs", "formations", "inscriptions"].forEach((c) => print("  " + c.padEnd(14) + dbx.getCollection(c).countDocuments()));
print("\n=== Comptes de démonstration ===");
print("  admin      : admin@ecole.fr                      / Admin123!");
print("  formateur  : " + formateurs[0].email.padEnd(38) + "/ Formateur123!");
print("  étudiant   : " + etudiants[0].email.padEnd(38) + "/ Etudiant123!");
print("  (tous les autres formateurs / étudiants ont le même mot de passe selon leur rôle)");
