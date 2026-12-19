# Rapport Technique — Plateforme École+ (Projet Master 1 MongoDB)

**Formation** : Master 1 — Bases de données NoSQL  
**Dépôt Git** : https://github.com/Emma-cpu-ops/Projet_mongodb_bdd.git  
**Équipe** : 3 étudiants  
- **Étudiant 1 — Dibe TIKPENTIYENA** : Base de données MongoDB, modélisation, peuplement, agrégations, index et performances  
- **Étudiant 2 — Grâce Ange Emmanuelle Aka** : Architecture backend Node.js/Express, authentification JWT, RBAC, règles de gestion et sécurité  
- **Étudiant 3 — Dhan-fred MBASSI-OKOGNA** : Interface web React/Vite, tableaux de bord, graphiques, fonctionnalités bonus (CSV, PDF, calendrier, notifications), tests fonctionnels et documentation  

---

## Table des matières

1. Présentation du projet et analyse des besoins
2. Cahier des charges fonctionnel
3. Architecture de l'application et choix des technologies
4. Modélisation MongoDB
5. Présentation des principales fonctionnalités
6. Pipelines d'agrégation
7. Index et performances (`explain("executionStats")`)
8. Sécurité de l'application
9. Organisation du travail en équipe et gestion Git
10. Difficultés rencontrées et solutions apportées
11. Tests réalisés
12. Conclusion et perspectives d'évolution

---

## 1. Présentation du projet et analyse des besoins

### 1.1 Contexte
Dans le cadre du Master 1, il nous a été demandé de concevoir et développer une véritable application web complète, sécurisée et multi-rôles permettant à une école de gérer ses étudiants, ses formateurs, ses formations et ses inscriptions, en s'appuyant obligatoirement sur la base de données NoSQL **MongoDB**.

À la différence d'un simple TP centré sur des requêtes isolées, **École+** répond à un besoin opérationnel complet : centraliser la gestion pédagogique, automatiser le contrôle des règles métier (capacité maximale, unicité des emails, bornage des notes, droits d'accès par rôle) et fournir des indicateurs statistiques exploitables en temps réel.

### 1.2 Parties prenantes et besoins principaux
Trois profils d'utilisateurs interagissent avec la plateforme :
- **L'administrateur** a besoin d'une vue globale sur l'activité (effectifs, taux de remplissage, catégories porteuses, meilleurs étudiants) et d'un contrôle complet sur les référentiels (étudiants, formateurs, formations, inscriptions et comptes).
- **Le formateur** a besoin de retrouver rapidement ses formations, consulter la liste des inscrits et saisir ou modifier leurs notes entre 0 et 20, sans pouvoir interférer avec les cours des autres formateurs.
- **L'étudiant** a besoin d'un catalogue clair (recherche, filtres par catégorie/statut/prix, tri), d'une inscription rapide sous réserve de places disponibles, d'une annulation encadrée et d'un espace personnel confidentiel pour consulter ses notes et sa moyenne générale.

---

## 2. Cahier des charges fonctionnel

### 2.1 Fonctionnalités obligatoires couvertes
| Module | Fonctionnalités implémentées |
| :--- | :--- |
| **Authentification** | Inscription publique (rôle `etudiant` forcé), connexion, déconnexion, JWT (cookie `httpOnly` + header `Bearer`), hachage `bcrypt`, changement de mot de passe, protection des routes privées et RBAC. |
| **Étudiants** | Affichage, création, consultation (inscriptions + moyenne), modification, suppression (admin), recherche texte (nom, prénom, email), filtre par niveau (`L1`–`M2`) et statut (`actif`, `inactif`, `diplome`). |
| **Formateurs** | Affichage, création, consultation des formations rattachées, modification, suppression contrôlée (admin), recherche et filtre par spécialité. |
| **Formations** | Catalogue, création, modification, consultation détaillée, suppression contrôlée (admin), recherche plein texte/regex, filtres (catégorie, statut, prix min/max), tri (prix, durée, date de début, titre). |
| **Inscriptions & Notes** | Inscription contrôlée, annulation encadrée, liste des inscriptions d'un étudiant, liste des inscrits d'une formation, saisie/modification des notes `[0..20]`, calcul de la moyenne générale. |
| **Statistiques** | Totaux globaux, inscriptions par formation, formations par catégorie, prix moyen, note moyenne générale, top 5 formations, top 5 étudiants, étudiants par niveau (5 graphiques Chart.js). |

### 2.2 Règles de gestion
1. **Unicité des emails** : vérifiée à la fois par index unique MongoDB et dans les services backend (`409 EMAIL_ALREADY_EXISTS`).
2. **Pas de double inscription** : index unique composé `{ etudiantId: 1, formationId: 1 }` + contrôle applicatif sur les inscriptions non annulées (`409 ALREADY_ENROLLED`).
3. **Capacité maximale** : vérification `activeCount < capaciteMax` avant inscription et maintien du compteur `nbInscrits` via `$inc`.
4. **Bornage des notes** : validateur `$jsonSchema` (`minimum: 0`, `maximum: 20`) + `validateNote()` côté API (`400 VALIDATION_ERROR`).
5. **Confidentialité des notes** : un étudiant ne peut consulter que ses propres inscriptions, notes et moyenne (`req.user.refId`).
6. **Périmètre formateur** : un formateur ne peut consulter et noter que les étudiants inscrits aux formations dont `formateurId === req.user.refId`.
7. **Suppression réservée à l'administrateur** : protégée par `authorize(ROLES.ADMIN)`.
8. **Suppression contrôlée d'une formation** : refusée (`409 FORMATION_HAS_INSCRIPTIONS`) tant qu'il existe au moins une inscription active ; idem pour un formateur responsable d'une formation (`409 FORMATEUR_HAS_FORMATIONS`).
9. **Validation et sécurisation des entrées** : contrôle de types, formats, longueurs, dates (`dateFin > dateDebut`), échappement HTML (`escapeHtml`) et suppression des opérateurs NoSQL (`$` / `.`).

---

## 3. Architecture de l'application et choix des technologies

### 3.1 Stack technique retenue
- **Base de données** : MongoDB Community Server 6+ (driver officiel Node.js `mongodb` v6, scripts `mongosh`).
- **Backend** : Node.js v20 + Express 4 (`helmet`, `cors`, `cookie-parser`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `dotenv`).
- **Frontend** : React 18 + Vite 5 + Bootstrap 5 + Bootstrap Icons + Chart.js.
- **Tests** : Node.js native test runner (`node --test`), base mockée en mémoire pour les tests unitaires/intégration et script `06_verification.js` côté MongoDB.

### 3.2 Justification des choix
- **JavaScript Full-Stack** : même langage côté base (`mongosh`), backend (`Node.js`) et frontend (`React`), ce qui facilite la collaboration et la relecture croisée entre les trois membres.
- **Driver natif `mongodb` au lieu de Mongoose** : maîtrise directe des requêtes, opérateurs (`$inc`, `$lookup`, `$unwind`, `$match`), projections et compatibilité exacte avec les validateurs `$jsonSchema` posés au niveau de la base.
- **Architecture backend en 4 couches** : `routes` → `middlewares` → `controllers` → `services` → `MongoDB`. Cette séparation isole les règles métier de la couche HTTP et rend chaque service testable indépendamment.
- **Proxy Vite en développement** : le frontend (`:5173`) redirige `/api` vers le backend (`:3000`), éliminant les blocages CORS en local.

### 3.3 Schéma d'architecture
```text
[Navigateur — React + Vite (:5173)]
         │  HTTP/JSON + JWT (Bearer / cookie httpOnly)
         ▼
[Backend — Node.js + Express (:3000)]
  Middlewares : Helmet · CORS · JSON 100kb · sanitizeNoSql · RateLimit · Auth JWT · RBAC
  Contrôleurs & Services : validation + règles métier + gestion centralisée des erreurs
         │  Driver officiel mongodb v6
         ▼
[MongoDB — Base ecole_formation (:27017)]
  5 collections · validateurs $jsonSchema · index uniques, composés, texte & partiel
```

---

## 4. Modélisation MongoDB

### 4.1 Collections créées (`db/01_schema_indexes.js`)
La base `ecole_formation` repose sur 5 collections dotées de validateurs `$jsonSchema` stricts :
1. **`utilisateurs`** : `email` (unique), `motDePasse` (hash bcrypt, `minLength: 20`), `role` (`admin` | `formateur` | `etudiant`), `refId` (`ObjectId` ou `null`), `statut`, `dateCreation`, `derniereConnexion`.
2. **`etudiants`** : `nom`, `prenom`, `email` (unique), `niveau` (`L1`..`M2`), `statut` (`actif` | `inactif` | `diplome`), `dateCreation`, `contact` (`{ telephone, ville }`).
3. **`formateurs`** : `nom`, `prenom`, `email` (unique), `specialite`, `statut` (`actif` | `inactif`).
4. **`formations`** : `titre`, `description`, `categorie`, `prix`, `dureeHeures`, `capaciteMax`, `nbInscrits`, `formateurId`, `dateDebut`, `dateFin`, `statut` (`ouverte` | `en_cours` | `terminee` | `annulee`), `tags`.
5. **`inscriptions`** : `etudiantId`, `formationId`, `dateInscription`, `statut` (`active` | `terminee` | `annulee`), `note` (`0..20` ou `null`), `dateNote`.

*(Voir le diagramme `erDiagram` complet dans `docs/Livrables_Diagrammes.md`.)*

### 4.2 Imbrication vs Références
- **Imbriqué** : `etudiants.contact` (toujours lu avec l'étudiant, taille bornée) et `formations.tags` (petit tableau propre à la formation).
- **Références par `ObjectId`** :
  - `utilisateurs.refId` sépare les identifiants sensibles (hash de mot de passe) des données métier.
  - `formations.formateurId` évite la duplication des informations d'un formateur sur toutes ses formations.
  - `inscriptions` forme une collection de liaison N-N dédiée, ce qui permet d'éviter une croissance non bornée des documents étudiants/formations et d'appliquer un index unique composé `{ etudiantId: 1, formationId: 1 }`.
- **Dénormalisation maîtrisée** : `formations.nbInscrits` stocke le nombre de places occupées pour accélérer le contrôle de capacité. Sa cohérence est garantie par `$inc` dans le backend et vérifiée par `db/06_verification.js`.

### 4.3 Peuplement automatique (`db/02_seed.js`)
Le script génère de façon reproductible (graine fixe) :
- **100 étudiants** (niveaux L1 à M2)
- **20 formateurs**
- **30 formations** (8 catégories, dont une volontairement complète)
- **250 inscriptions** (dont ~8 % annulées)
- **121 comptes utilisateurs** (1 admin + 20 formateurs + 100 étudiants, mots de passe bcrypt `$2b$`, coût 10).

---

## 5. Présentation des principales fonctionnalités

- **Authentification & Espace personnel** : page de connexion en deux colonnes avec validation des champs, affichage/masquage du mot de passe, messages d'erreur clairs et redirection automatique selon le rôle.
- **Tableau de bord Administrateur** : cartes KPI (étudiants, formateurs, formations, inscriptions actives, prix moyen, note moyenne) et 5 graphiques interactifs (Chart.js) : inscriptions par formation, formations par catégorie, top 5 formations, top 5 étudiants et répartition par niveau.
- **Gestion CRUD complète (Admin)** : formulaires d'ajout/modification avec validation, recherche multicritères, filtres dynamiques, pagination, confirmation de suppression et gestion des comptes (`/utilisateurs`).
- **Espace Formateur** : vue des formations dont il est responsable, accès à la liste des inscrits et saisie directe des notes (0 à 20) avec calcul de la moyenne par formation.
- **Espace Étudiant** : exploration du catalogue (recherche, catégorie, statut, prix, tri), inscription en un clic si des places sont disponibles, annulation tant que la formation n'a pas débuté, relevé de notes et moyenne générale.

---

## 6. Pipelines d'agrégation

Tous les pipelines obligatoires (`$match`, `$group`, `$project`, `$sort`, `$limit`, `$lookup`, `$unwind`) sont implémentés dans `db/04_aggregations.js` et reproduits dans le tableau de bord :

- **S1 — Totaux** : comptage des étudiants, formateurs, formations et inscriptions non annulées.
- **S2 — Inscriptions par formation** : `$match` → `$group` (`$sum: 1`) → `$lookup` (vers `formations`) → `$unwind` → `$project` → `$sort`.
- **S3 — Formations par catégorie** : `$group` (`$sum: 1`, `$avg: "$prix"`) → `$project` (`$round`) → `$sort`.
- **S4 — Prix moyen** : `$group` (`_id: null`, `$avg`, `$min`, `$max`) → `$project`.
- **S5 — Note moyenne générale** : `$match` (`note: { $ne: null }`) → `$group` (`$avg`) → `$project`.
- **S6 — Top 5 formations** : pipeline S2 complété par `$limit: 5`.
- **S7 — Top 5 étudiants** : `$match` → `$group` (`$avg: "$note"`) → `$match` (`nbNotes >= 2`) → `$sort` → `$limit: 5` → `$lookup` (vers `etudiants`) → `$unwind` → `$project`.
- **S8 — Taux de remplissage** : `$project` avec `$divide` et `$multiply` sur `nbInscrits / capaciteMax`.

---

## 7. Index et performances

### 7.1 Index créés (`db/01_schema_indexes.js`)
| Collection | Index | Type | Rôle |
| :--- | :--- | :--- | :--- |
| `utilisateurs` | `{ email: 1 }` | Unique | Unicité des comptes, login rapide |
| `etudiants` | `{ email: 1 }` | Unique | Règle d'unicité |
| `etudiants` | `{ niveau: 1, nom: 1 }` | Composé | Filtrage par niveau + tri alphabétique |
| `formateurs` | `{ email: 1 }` | Unique | Règle d'unicité |
| `formations` | `{ categorie: 1, prix: 1 }` | Composé | Filtrage catalogue catégorie + prix |
| `formations` | `{ formateurId: 1 }` | Simple | Chargement des formations d'un formateur |
| `formations` | `{ titre: "text", description: "text" }` | Texte (FR) | Recherche plein texte pondérée |
| `inscriptions` | `{ etudiantId: 1, formationId: 1 }` | Unique composé | Anti-doublon + historique étudiant |
| `inscriptions` | `{ formationId: 1, statut: 1 }` | Composé | Liste des inscrits actifs d'une formation |
| `inscriptions` | `{ note: 1 }` | Partiel | Calcul des moyennes sur les notes numériques |

### 7.2 Comparaison `COLLSCAN` vs `IXSCAN` (`db/05_index_performance.js`)
Le script exécute `explain("executionStats")` dans deux contextes :
1. Sur les collections de l'application (avec `hint({ $natural: 1 })` pour forcer le `COLLSCAN` et comparer avec le plan indexé `IXSCAN`).
2. Sur une collection temporaire de **100 000 documents** (`bench_inscriptions`) afin de rendre nettement mesurables la baisse du nombre de documents examinés (`totalDocsExamined`) et du temps d'exécution (`executionTimeMillis`).

---

## 8. Sécurité de l'application

1. **Chiffrement des mots de passe** : `bcryptjs` (coût `12` à l'inscription via l'API, compatible avec les hashs `$2b$` coût `10` générés par le seed). Le champ `motDePasse` est systématiquement exclu des projections API.
2. **Authentification & sessions** : JWT signé (`JWT_SECRET`, expiration `24h`) transmis en cookie `httpOnly` (`sameSite: 'lax'`, `secure: true` en production) et accepté via l'en-tête `Authorization: Bearer <token>`.
3. **Contrôle d'accès (RBAC)** : middleware `authorize(...roles)` sur chaque route sensible + contrôle de propriété (`refId`) dans les services pour empêcher toute élévation de privilèges ou accès transversal (IDOR). Sur `POST /api/auth/register`, le rôle est forcé à `etudiant`.
4. **Protection contre les injections NoSQL** : middleware global `sanitizeRequest` supprimant récursivement toute clé commençant par `$` ou contenant `.` dans `req.body`, `req.query` et `req.params`, associé à la validation stricte des `ObjectId` (`/^[a-fA-F0-9]{24}$/`).
5. **Protection XSS (équivalent `htmlspecialchars()`)** : fonction `escapeHtml()` dans `src/utils/security.js` convertissant `&`, `<`, `>`, `"`, `'` et `/` en entités HTML lors de la validation des champs texte, complétée par les en-têtes HTTP de `helmet`.
6. **Protection brute-force & DoS** : `express-rate-limit` (20 requêtes / 15 min sur `/api/auth/login` et `/api/auth/register`, 300 requêtes / 15 min sur `/api`), taille JSON limitée à `100kb`, et masquage des stack traces en production.

---

## 9. Organisation du travail en équipe et gestion Git

Le dépôt GitHub `Emma-cpu-ops/Projet_mongodb_bdd` utilise une stratégie multi-branches claire :
- **`main`** : branche stable du projet.
- **`feature/db-mongodb`** (Étudiant 1 — Dibe TIKPENTIYENA) : schéma, index, peuplement, CRUD, agrégations et performances (`db/`, `docs/`).
- **`dev`** (Étudiant 2 — Grâce Ange Emmanuelle Aka) : code backend Express isolé (`src/`, `server.js`, `tests/`).
- **`feature/frontend`** (Étudiant 3 — Dhan-fred MBASSI-OKOGNA) : interface React + Vite (`frontend/`).
- **`mix-test`** : branche d'intégration regroupant les trois contributions alignées et testées ensemble.

Les commits sont atomiques et préfixés selon leur nature (`feat`, `docs`, `Merge branch`), permettant de tracer clairement la participation de chaque membre.

---

## 10. Difficultés rencontrées et solutions apportées

| Difficulté | Solution mise en place |
| :--- | :--- |
| **Divergence initiale de nommage entre le backend et le schéma MongoDB** (`passwordHash` vs `motDePasse`, `etudiantId`/`formateurId` vs `refId`, `duree` vs `dureeHeures`, libellés de statuts) | Alignement complet de `src/config/constants.js`, des validateurs, des services et des tests sur le schéma exact `ecole_formation` de l'Étudiant 1. |
| **Conflit Git lors de la fusion de `feature/db-mongodb`** sur `README.md` | Résolution manuelle du `README.md` et séparation stricte entre `dev` (travail individuel Étudiant 2) et `mix-test` (intégration commune). |
| **Format des réponses API vs attentes des pages React** (absence de pagination, jointures et agrégats HTTP dédiés) | Adaptateur `frontend/src/api/backend/server.js` + cache de 60 s (pour respecter la limite de 300 req/15 min) et décodage HTML à l'affichage. |
| **Prévention des doubles inscriptions et dépassements de capacité** | Double protection : contrôle métier + `$inc` côté backend et index unique composé `{ etudiantId: 1, formationId: 1 }` côté MongoDB. |
| **Exécution des tests unitaires sans serveur MongoDB actif** | Création d'une base en mémoire `tests/helpers/mockDb.js` compatible avec les requêtes et opérateurs du backend. |

---

## 11. Tests réalisés

1. **Contrôle d'intégrité MongoDB (`db/06_verification.js`)** : **18/18 vérifications OK** (volumes minimum, capacités respectées, cohérence de `nbInscrits`, absence de doublons, notes dans `[0..20]`, aucune note sur inscription annulée, intégrité référentielle, présence de tous les index requis).
2. **Tests unitaires & d'intégration Backend (`npm test`)** : **9/9 tests passés** :
   - Échappement XSS (`escapeHtml`).
   - Neutralisation d'injections NoSQL (`$ne`, `$gt`, clés avec `.`).
   - Validation `ObjectId`, email, mot de passe et note `[0..20]`.
   - Authentification (`/register`, `/login`, cookie `httpOnly`, `/me`, blocage 401/403).
   - Règles métier (unicité emails, pas de double inscription, capacité max, suppression formation contrôlée, notation formateur propriétaire uniquement, confidentialité des notes étudiant).
3. **Test d'intégration réel Express ↔ MongoDB (`ecole_formation`)** : connexion vérifiée avec les trois comptes de démonstration (`admin@ecole.fr`, `lucas.bernard.f1@ecole.fr`, `sarah.guerin.e1@etu.ecole.fr`), lecture des 100 étudiants / 30 formations / 16 inscriptions du formateur, et insertion d'un nouvel étudiant validée par le `$jsonSchema` réel.
4. **Build Frontend (`npm run build` dans `frontend/`)** : compilation Vite réussie (`75 modules transformed`).

---

## 12. Conclusion et perspectives d'évolution

Ce projet nous a permis de mettre en pratique l'ensemble du cycle de vie d'une application web orientée NoSQL : modélisation documentaire argumentée, validation côté base, pipelines d'agrégation, optimisation par indexation, API REST sécurisée et interface React multi-rôles.

**Perspectives d'évolution (bonus identifiés dans le cahier des charges)** :
- Exposer des endpoints REST d'agrégation dédiés (`/api/stats`, pagination serveur) afin de déléguer encore davantage de calculs à MongoDB.
- Ajouter l'export **PDF / CSV** des relevés de notes et listes d'émargement.
- Mettre en place l'envoi d'emails automatiques (confirmation d'inscription, publication d'une note) et des notifications en temps réel.
- Conteneuriser l'ensemble avec **Docker Compose** (MongoDB + Backend + Frontend) pour un déploiement en une commande.
- Ajouter un **calendrier interactif** des sessions de formation.
