 Base de données et backend MongoDB

---

## 1. Modélisation MongoDB

### 1.1 Schéma des collections

```
utilisateurs                 etudiants                    formateurs
 _id                          _id                          _id
 email (unique)               nom, prenom                  nom, prenom
 motDePasse (bcrypt)          email (unique)               email (unique)
 role: admin|formateur|       niveau: L1..M2               specialite
       etudiant               statut                       statut
 refId ──────────────┬──────► dateCreation
 statut               │       contact { telephone, ville }  ◄──┐
 dateCreation         │                                        │
                      └──────────────────────────────────────►─┘ (selon le rôle)

formations                                   inscriptions
 _id                                          _id
 titre, description, categorie                etudiantId ──► etudiants._id
 prix, dureeHeures                            formationId ─► formations._id
 capaciteMax, nbInscrits                      dateInscription
 formateurId ──► formateurs._id               statut: active|annulee|terminee
 dateDebut, dateFin, statut                   note (0..20 ou null), dateNote
 tags [ ... ]
```

Relations : un formateur a plusieurs formations (1-N) ; un étudiant suit plusieurs formations et une formation accueille plusieurs étudiants (N-N), portée par la collection `inscriptions`.

### 1.2 Documents imbriqués ou références : justification des choix

| Choix | Décision | Justification |
|---|---|---|
| `contact` (téléphone, ville) dans `etudiants` | **Imbriqué** | Toujours lu avec l'étudiant, jamais interrogé seul, taille bornée. |
| `tags` dans `formations` | **Imbriqué** (tableau) | Petite liste, propre à la formation. |
| `note` dans `inscriptions` | **Imbriquée** | Une note n'existe que pour un couple étudiant/formation, c'est un attribut de l'inscription (le cahier des charges le prévoit : « note éventuelle »). |
| Inscriptions | **Collection séparée avec références** | Relation N-N avec attributs (date, statut, note). Imbriquer dans l'étudiant ou la formation ferait grossir les documents sans borne, dupliquerait l'information et rendrait les requêtes « depuis l'autre côté » lourdes. Une collection dédiée permet un index unique sur (étudiant, formation). |
| `formateurId` dans `formations` | **Référence** | Un formateur change rarement ; dupliquer ses données dans chaque formation créerait des incohérences. |
| `utilisateurs` séparée de `etudiants` / `formateurs` | **Référence** (`refId`) | Sépare l'authentification (mot de passe) des données métier : le hash n'est jamais renvoyé par une requête sur les étudiants. L'administrateur n'a pas de fiche métier (`refId` = null). |
| `nbInscrits` dans `formations` | **Dénormalisation volontaire** | Permet de vérifier la capacité en une seule opération atomique, sans recompter les inscriptions. Contrepartie : il faut le maintenir (fait dans les fonctions d'inscription, d'annulation et de suppression) et `06_verification.js` contrôle sa cohérence. |

### 1.3 Règles de gestion : où chacune est garantie

| Règle du cahier des charges | Mécanisme |
|---|---|
| Email étudiant unique / formateur unique | Index **unique** sur `email` |
| Pas de double inscription | Index **unique** composé `(etudiantId, formationId)` |
| Capacité maximale | `updateOne` conditionnel atomique : `{ _id, $expr: { $lt: ["$nbInscrits", "$capaciteMax"] } }` + `$inc` |
| Note entre 0 et 20 | Validateur `$jsonSchema` (`minimum: 0`, `maximum: 20`) + contrôle dans `attribuerNote` |
| Formateur ne note que ses étudiants | `attribuerNote` cherche la formation avec `{ _id, formateurId }` avant d'écrire |
| Étudiant ne voit que ses notes | Toute requête de notes filtre sur `etudiantId` de l'utilisateur connecté (`releveNotesEtudiant`) |
| Suppression d'une formation contrôlée | `supprimerFormation` refuse s'il reste des inscriptions non annulées |
| Seul l'admin supprime | Vérification du rôle par le backend (étudiant 2) avant d'appeler ces fonctions |
| Données valides | Validateurs `$jsonSchema` (types, énumérations, formats d'email) |

Remarque à connaître : MongoDB sans réplication n'offre pas de transactions multi-documents. Pour l'inscription, on réserve d'abord la place (opération atomique), puis on crée l'inscription ; si la création échoue, on libère la place (compensation). C'est ce qui évite le dépassement de capacité même si deux étudiants cliquent en même temps.

### 1.4 Volume et données de test

100 étudiants, 20 formateurs, 30 formations (8 catégories), 250 inscriptions (dont environ 8 % annulées), 121 comptes. Une formation est volontairement complète pour démontrer la règle de capacité. Génération pseudo-aléatoire avec graine : mêmes données à chaque exécution.

---

## 2. Pipelines d'agrégation (section du rapport)

| # | Objectif | Étapes | Utilisé pour |
|---|---|---|---|
| S2 | Inscriptions par formation | `$match` → `$group` → `$lookup` → `$unwind` → `$project` → `$sort` | Graphique 1 |
| S3 | Formations par catégorie | `$group` → `$project` → `$sort` | Graphique 2 |
| S4 | Prix moyen | `$group` (`$avg`, `$min`, `$max`) | Carte du tableau de bord |
| S5 | Note moyenne générale | `$match` (note non nulle) → `$group` | Carte du tableau de bord |
| S6 | Top 5 formations | S2 + `$limit` | Graphique 3 |
| S7 | Top 5 étudiants | `$match` → `$group` → `$match` (≥ 2 notes) → `$sort` → `$limit` → `$lookup` → `$unwind` → `$project` | Tableau |
| S8 | Taux de remplissage | `$project` avec `$divide` et `$multiply` | Tableau |
| S9 / S10 | Étudiants par niveau ; inscriptions par mois | `$group` (`$year`, `$month`) | Graphiques bonus |
| E1 | Relevé et moyenne d'un étudiant | `$match` → `$lookup` → `$unwind` → `$project` | Espace étudiant |
| F1 / F2 | Étudiants d'une formation ; formations d'un formateur avec moyenne | `$lookup` avec sous-pipeline | Espace formateur |

À expliquer : `$lookup` joue le rôle d'une jointure ; `$unwind` « déplie » le tableau produit par `$lookup` ; on filtre (`$match`) le plus tôt possible pour réduire le volume traité ; `$group` avec `_id: null` calcule un agrégat global.

Sécurité de la recherche : le texte saisi par l'utilisateur est échappé avant d'entrer dans une expression régulière (`rechercherFormations`), sinon une saisie comme `.*` serait interprétée comme un motif.

---

## 3. Index et performances (section du rapport)

Index créés :

| Collection | Index | Type | Usage |
|---|---|---|---|
| etudiants | `{email}` | unique | règle d'unicité, connexion |
| etudiants | `{niveau, nom}` | **composé** | filtre par niveau + tri alphabétique |
| formateurs | `{email}` | unique | règle d'unicité |
| formations | `{categorie, prix}` | **composé** | filtre catégorie + fourchette de prix |
| formations | `{formateurId}` | simple | formations d'un formateur |
| formations | `titre`, `description` | texte (français) | recherche plein texte |
| inscriptions | `{etudiantId, formationId}` | unique composé | anti-doublon + inscriptions d'un étudiant |
| inscriptions | `{formationId, statut}` | composé | étudiants d'une formation |

Résultats à coller dans ton rapport : lance `mongosh --file 05_index_performance.js` et recopie **tes** tableaux. Ordre de grandeur obtenu lors de mes essais (collection de test de 100 000 documents) :

| Requête | Sans index | Avec index |
|---|---|---|
| Recherche par `etudiantId` | COLLSCAN, 100 000 documents examinés | IXSCAN, 20 documents examinés |
| Catégorie + prix : index simple vs composé | 16 666 clés examinées | 605 clés examinées |

Sur les vraies collections (100 à 250 documents) l'écart en millisecondes est nul : c'est pourquoi le script ajoute une collection de test de 100 000 documents. Dis-le au jury, c'est un point de rigueur.

Lecture d'un `explain("executionStats")` : `winningPlan` (COLLSCAN ou IXSCAN), `totalDocsExamined` (documents lus), `totalKeysExamined` (entrées d'index lues), `nReturned` (résultats), `executionTimeMillis` (durée). Un bon index fait tendre `totalDocsExamined` vers `nReturned`.

---

## 4. Organisation Git (2 points du barème)

Chaque membre doit avoir des commits réguliers, des branches et des fusions. Proposition pour toi :

```bash
git checkout -b feature/db-schema      # puis commit de 01_schema_indexes.js
git checkout -b feature/db-seed        # 02_seed.js
git checkout -b feature/db-crud        # 03_crud_services.js
git checkout -b feature/db-aggregations
git checkout -b feature/db-performance
# à chaque fin de branche : pull request ou merge dans develop, puis dans main
```
Fais des commits petits et avec un message clair (« Ajout du validateur jsonSchema sur inscriptions »). Ne copie pas tout d'un coup à la fin.

---

## 5. Préparation de la soutenance

Le jury peut te demander d'écrire une requête MongoDB en direct. Entraîne-toi à la main sur ces cas :

1. Étudiants de niveau M1 triés par nom : `db.etudiants.find({niveau:"M1"}).sort({nom:1})`
2. Formations de prix entre 300 et 500 : `db.formations.find({prix:{$gte:300,$lte:500}})`
3. Étudiants dont le nom commence par « Du » : `db.etudiants.find({nom:/^Du/i})`
4. Passer tous les étudiants L1 inactifs en actifs : `db.etudiants.updateMany({niveau:"L1",statut:"inactif"},{$set:{statut:"actif"}})`
5. Nombre d'inscriptions par formation : `db.inscriptions.aggregate([{$group:{_id:"$formationId",n:{$sum:1}}},{$sort:{n:-1}}])`
6. Moyenne des notes d'un étudiant : `$match` sur `etudiantId`, puis `$group` avec `$avg`.

Questions probables et idées de réponse :

- **Pourquoi MongoDB plutôt qu'une base relationnelle ?** Schéma flexible, documents proches des objets du code, agrégations puissantes. Reconnais honnêtement que les relations N-N demandent plus de discipline qu'en SQL.
- **Pourquoi une collection `inscriptions` séparée ?** Relation N-N avec attributs, croissance non bornée, index unique anti-doublon.
- **Qu'est-ce qui empêche de dépasser la capacité si deux étudiants s'inscrivent en même temps ?** L'`updateOne` conditionnel avec `$inc` est atomique sur le document formation.
- **Quel est le risque de `nbInscrits` ?** Une dénormalisation peut se désynchroniser ; on la met à jour dans chaque fonction et on la contrôle avec `06_verification.js`.
- **Différence entre COLLSCAN et IXSCAN ?** Lecture de tous les documents contre lecture ciblée via l'arbre d'index (B-tree).
- **Pourquoi un index composé et dans quel ordre ?** Règle du préfixe : l'index `{categorie, prix}` sert les filtres sur `categorie` seule ou `categorie` + `prix`, pas sur `prix` seul.
- **Comment sont protégés les mots de passe ?** Hash bcrypt avec sel intégré et coût 10, jamais stockés en clair, collection séparée.
- **Que fait `$lookup` ?** Jointure gauche vers une autre collection ; `$unwind` aplatit le tableau résultat.
- **Injection NoSQL ?** Ne jamais construire un filtre en passant directement un objet reçu du client (ex. `{"$ne": ""}` à la place d'un mot de passe) ; caster les entrées en chaînes, valider les formats, échapper les regex.
