# Plateforme de Gestion de Formations (Master 1 - MongoDB)

Application web développée en **JavaScript (Node.js / Express)** avec **MongoDB** permettant de gérer une plateforme de formation en ligne : utilisateurs, étudiants, formateurs, formations, inscriptions, notes et statistiques.

---

## Prérequis

- **Node.js** (v18+ recommandé, testé avec v20)
- **npm**
- **MongoDB** (`mongod` en local ou MongoDB Atlas)

---

## Installation

1. Se placer dans le dossier du projet et installer les dépendances :
   ```bash
   npm install
   ```

2. Créer le fichier `.env` à partir de `.env.example` :
   ```bash
   cp .env.example .env
   ```
   Adapter si besoin `MONGODB_URI`, `MONGODB_DB_NAME` et `JWT_SECRET`.

---

## Lancement

- **Mode développement** (rechargement automatique) :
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

Les tests couvrent la sécurité (anti-XSS, anti-injection NoSQL, validation), l'authentification JWT/RBAC et les règles de gestion métier (sans nécessiter de serveur MongoDB actif grâce à un mock en mémoire) :

```bash
npm test
```

---

## Architecture du projet (Backend - Étudiant 2)

```text
├── server.js                  # Point d'entrée (connexion MongoDB + serveur HTTP)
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

## Rôles et Sécurité

- **Rôles** : `admin`, `formateur`, `etudiant`
- **Authentification** : JWT stocké en cookie `httpOnly` (`sameSite: lax`) et accepté en header `Authorization: Bearer <token>`.
- **Mots de passe** : chiffrés avec `bcryptjs` (12 salt rounds).
- **Sécurité** :
  - Protection HTTP via `helmet` et limitation de débit (`express-rate-limit`).
  - Protection anti-XSS via `escapeHtml()` (équivalent JS de `htmlspecialchars()`).
  - Protection anti-injection NoSQL via filtrage des opérateurs `$` et `.` (`sanitizeNoSql`) et validation stricte des `ObjectId`.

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
