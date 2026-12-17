# Plateforme de Gestion de Formations (Master 1 - MongoDB)

Application web développée en **JavaScript (Node.js / Express)** avec **MongoDB** permettant de gérer une plateforme de formation en ligne : utilisateurs, étudiants, formateurs, formations, inscriptions, notes et statistiques.

---

## Prérequis

- **Node.js** (v18+ recommandé, testé avec v20)
- **npm**
- **MongoDB Community Server** (`mongod` en local sur le port `27017`)
- **`mongosh`** (shell MongoDB) pour exécuter les scripts de la partie Base de données

---

## Installation et peuplement de la base (Étudiant 1)

1. Créer les collections, validateurs `$jsonSchema`, index et peupler la base `ecole_formation` :
   ```bash
   cd db
   ./run_all.sh
   ```
   *(Exécute `01_schema_indexes.js`, `02_seed.js` et `06_verification.js` : 100 étudiants, 20 formateurs, 30 formations, 250 inscriptions, 121 comptes).*

2. Comptes de démonstration créés par le seed :
   - **Admin** : `admin@ecole.fr` / `Admin123!`
   - **Formateur** : `lucas.bernard.f1@ecole.fr` / `Formateur123!`
   - **Étudiant** : `sarah.guerin.e1@etu.ecole.fr` / `Etudiant123!`

---

## Installation et lancement du Backend (Étudiant 2)

1. Revenir à la racine du projet et installer les dépendances :
   ```bash
   npm install
   ```

2. Créer le fichier `.env` à partir de `.env.example` :
   ```bash
   cp .env.example .env
   ```

3. Démarrer le serveur :
   - **Mode développement** :
     ```bash
     npm run dev
     ```
   - **Mode production** :
     ```bash
     npm start
     ```

Le serveur démarre par défaut sur `http://localhost:3000`.

---

## Tests automatisés

Les tests couvrent la sécurité (anti-XSS, anti-injection NoSQL, validation), l'authentification JWT/RBAC et les règles de gestion métier :

```bash
npm test
```

---

## Architecture du projet

```text
├── server.js                  # Point d'entrée (connexion MongoDB + serveur HTTP)
├── db/                        # Scripts MongoDB (schéma, index, seed, agrégations)
├── src/
│   ├── app.js                 # Configuration Express (Helmet, CORS, RateLimit, routes)
│   ├── config/                # Variables d'environnement, connexion DB, constantes
│   ├── middlewares/           # Auth JWT, RBAC (rôles), sanitization NoSQL, erreurs
│   ├── services/              # Logique métier et règles de gestion
│   ├── controllers/           # Contrôleurs HTTP
│   ├── routes/                # Définition des routes API (/api/...)
│   └── utils/                 # AppError, escapeHtml (XSS), validateurs
└── tests/                     # Tests unitaires et d'intégration (node --test)
```

---

## Endpoints API principaux (`/api`)

| Ressource | Endpoints | Accès |
| :--- | :--- | :--- |
| **Santé** | `GET /api/health` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/password` | Public / Connecté |
| **Utilisateurs** | `GET / POST / PATCH /:id / DELETE /:id` sur `/api/users` | `admin` |
| **Étudiants** | `GET /api/etudiants`, `GET /:id`, `POST / PUT / DELETE` | `admin` (lecture `formateur` / soi-même pour `etudiant`) |
| **Formateurs** | `GET /api/formateurs`, `GET /:id`, `POST / PUT / DELETE` | Connecté / `admin` pour écriture |
| **Formations** | `GET /api/formations`, `GET /:id`, `POST / PUT / DELETE` | Connecté / `admin` pour écriture |
| **Inscriptions** | `GET /api/inscriptions`, `POST /`, `PATCH /:id/annuler`, `PATCH /:id/note`, `GET /etudiants/:etudiantId/moyenne` | Selon rôle & propriété |
