// =====================================================================
// 01_schema_indexes.js : création des collections, validateurs, index
// Exécution :  mongosh --file 01_schema_indexes.js
// =====================================================================
const dbName = "ecole_formation";
const dbx = db.getSiblingDB(dbName);

// On repart de zéro pour pouvoir relancer le script sans erreur
["utilisateurs", "etudiants", "formateurs", "formations", "inscriptions"].forEach(
  (c) => dbx.getCollection(c).drop()
);

const STATUTS_PERSONNE = ["actif", "inactif"];

// ---------------------------------------------------------------------
// 1) Collections avec validation $jsonSchema (règles de gestion côté BD)
// ---------------------------------------------------------------------
dbx.createCollection("utilisateurs", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["email", "motDePasse", "role", "statut", "dateCreation"],
      properties: {
        email: { bsonType: "string", pattern: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$" },
        motDePasse: { bsonType: "string", minLength: 20, description: "hash bcrypt, jamais en clair" },
        role: { enum: ["admin", "formateur", "etudiant"] },
        refId: { bsonType: ["objectId", "null"], description: "_id dans etudiants ou formateurs" },
        statut: { enum: STATUTS_PERSONNE },
        dateCreation: { bsonType: "date" },
        derniereConnexion: { bsonType: ["date", "null"] },
      },
    },
  },
});

dbx.createCollection("etudiants", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["nom", "prenom", "email", "niveau", "statut", "dateCreation"],
      properties: {
        nom: { bsonType: "string", minLength: 1 },
        prenom: { bsonType: "string", minLength: 1 },
        email: { bsonType: "string", pattern: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$" },
        niveau: { enum: ["L1", "L2", "L3", "M1", "M2"] },
        statut: { enum: ["actif", "inactif", "diplome"] },
        dateCreation: { bsonType: "date" },
        contact: {
          bsonType: "object",
          properties: { telephone: { bsonType: "string" }, ville: { bsonType: "string" } },
        },
      },
    },
  },
});

dbx.createCollection("formateurs", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["nom", "prenom", "email", "specialite", "statut"],
      properties: {
        nom: { bsonType: "string", minLength: 1 },
        prenom: { bsonType: "string", minLength: 1 },
        email: { bsonType: "string", pattern: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$" },
        specialite: { bsonType: "string" },
        statut: { enum: STATUTS_PERSONNE },
      },
    },
  },
});

dbx.createCollection("formations", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: [
        "titre", "description", "categorie", "prix", "dureeHeures",
        "capaciteMax", "nbInscrits", "formateurId", "dateDebut", "dateFin", "statut",
      ],
      properties: {
        titre: { bsonType: "string", minLength: 3 },
        description: { bsonType: "string" },
        categorie: { bsonType: "string" },
        prix: { bsonType: ["double", "int", "long", "decimal"], minimum: 0 },
        dureeHeures: { bsonType: ["int", "long", "double"], minimum: 1 },
        capaciteMax: { bsonType: ["int", "long", "double"], minimum: 1 },
        nbInscrits: { bsonType: ["int", "long", "double"], minimum: 0, description: "places occupées (inscriptions non annulées)" },
        formateurId: { bsonType: "objectId" },
        dateDebut: { bsonType: "date" },
        dateFin: { bsonType: "date" },
        statut: { enum: ["ouverte", "en_cours", "terminee", "annulee"] },
        tags: { bsonType: "array", items: { bsonType: "string" } },
      },
    },
  },
});

dbx.createCollection("inscriptions", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["etudiantId", "formationId", "dateInscription", "statut"],
      properties: {
        etudiantId: { bsonType: "objectId" },
        formationId: { bsonType: "objectId" },
        dateInscription: { bsonType: "date" },
        statut: { enum: ["active", "annulee", "terminee"] },
        // Règle : une note est comprise entre 0 et 20 (ou absente = null)
        note: { bsonType: ["double", "int", "long", "decimal", "null"], minimum: 0, maximum: 20 },
        dateNote: { bsonType: ["date", "null"] },
      },
    },
  },
});

// ---------------------------------------------------------------------
// 2) Index
// ---------------------------------------------------------------------
// utilisateurs
dbx.utilisateurs.createIndex({ email: 1 }, { unique: true, name: "uniq_user_email" });
dbx.utilisateurs.createIndex({ role: 1 }, { name: "idx_user_role" });

// etudiants : email unique (règle de gestion) + composé niveau/nom (filtre + tri)
dbx.etudiants.createIndex({ email: 1 }, { unique: true, name: "uniq_etudiant_email" });
dbx.etudiants.createIndex({ niveau: 1, nom: 1 }, { name: "idx_etudiant_niveau_nom" });
dbx.etudiants.createIndex({ nom: 1, prenom: 1 }, { name: "idx_etudiant_nom_prenom" });

// formateurs
dbx.formateurs.createIndex({ email: 1 }, { unique: true, name: "uniq_formateur_email" });
dbx.formateurs.createIndex({ specialite: 1 }, { name: "idx_formateur_specialite" });

// formations
dbx.formations.createIndex({ categorie: 1, prix: 1 }, { name: "idx_formation_categorie_prix" }); // composé
dbx.formations.createIndex({ formateurId: 1 }, { name: "idx_formation_formateur" });
dbx.formations.createIndex({ statut: 1, dateDebut: 1 }, { name: "idx_formation_statut_date" });
dbx.formations.createIndex(
  { titre: "text", description: "text" },
  { name: "txt_formation", default_language: "french", weights: { titre: 5, description: 1 } }
);

// inscriptions : unique (etudiantId, formationId) => pas de double inscription
dbx.inscriptions.createIndex({ etudiantId: 1, formationId: 1 }, { unique: true, name: "uniq_inscription_etudiant_formation" });
dbx.inscriptions.createIndex({ formationId: 1, statut: 1 }, { name: "idx_inscription_formation_statut" });
dbx.inscriptions.createIndex({ note: 1 }, { name: "idx_inscription_note", partialFilterExpression: { note: { $exists: true, $type: "number" } } });

print("Base '" + dbName + "' prête. Collections : " + dbx.getCollectionNames().join(", "));
["utilisateurs", "etudiants", "formateurs", "formations", "inscriptions"].forEach((c) => {
  print("  " + c + " -> " + dbx.getCollection(c).getIndexes().map((i) => i.name).join(", "));
});
