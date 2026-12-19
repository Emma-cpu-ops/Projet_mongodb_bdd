# École+ — Front-end (React + Vite)

Interface web de la plateforme de gestion de formations (Projet Master 1 MongoDB).
Elle couvre les trois rôles du cahier des charges : **administrateur**, **formateur** et **étudiant**.

## Prérequis

- [Node.js](https://nodejs.org) 18 ou plus récent (`node -v` pour vérifier)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) démarré en local (port 27017) et [mongosh](https://www.mongodb.com/try/download/shell)
- VS Code (et Git Bash, fourni avec Git pour Windows, pour lancer `run_all.sh`)

## Lancement complet en local (base + backend + front)

Ce dossier `frontend/` se place à la racine du dépôt, à côté du backend (`server.js`, `src/`) et des scripts `db/` de la branche **`mix-test`** (ou `dev` + `feature/db-mongodb`).

```
Projet_mongodb_bdd/
├── db/            ← scripts MongoDB (Étudiant 1)
├── src/, server.js← API Express (Étudiant 2)
└── frontend/      ← ce dossier (Étudiant 3)
```

Ouvrez le dossier `Projet_mongodb_bdd` dans VS Code et utilisez **deux terminaux** (bouton **+** du panneau Terminal).

**1. Base de données** (une seule fois, ou pour remettre les données à zéro) — dans Git Bash :
```bash
cd db
./run_all.sh
```
Sans Git Bash (PowerShell), lancer les trois scripts à la main depuis la racine :
```powershell
mongosh --file db/01_schema_indexes.js
mongosh --file db/02_seed.js
mongosh --file db/06_verification.js
```

**2. Backend** — terminal 1, à la racine du dépôt :
```bash
npm install
copy .env.example .env     # PowerShell / CMD   (cp .env.example .env sous Git Bash)
npm run dev                # http://localhost:3000
```

**3. Front-end** — terminal 2 :
```bash
cd frontend
npm install
npm run dev                # http://localhost:5173 s’ouvre dans le navigateur
```

Vite redirige les appels `/api/...` vers `http://localhost:3000` (voir `vite.config.js`) : pas de problème de CORS, inutile de modifier `CORS_ORIGIN` du backend.

Pour arrêter : **Ctrl + C** dans chaque terminal.

## Deux modes de fonctionnement

Le fichier `.env` du front choisit d’où viennent les données :

| `VITE_USE_MOCK` | Comportement |
|---|---|
| `false` (par défaut) | Vrai backend Express + MongoDB du dépôt. |
| `true` | Données de démonstration générées dans le navigateur (100 étudiants, 20 formateurs, 30 formations, 200 inscriptions). Ni backend ni MongoDB nécessaires : pratique pour travailler l’interface seule. |

Après une modification du `.env`, redémarrez `npm run dev`.

## Comment le front s’adapte au backend

Le backend renvoie les documents MongoDB bruts (`{ success, data }`), sans pagination, jointures ni statistiques. L’adaptateur `src/api/backend/server.js` :
- charge les collections autorisées pour le rôle connecté (5 requêtes au plus, gardées 60 s en cache, car l’API limite à 300 requêtes par quart d’heure) ;
- calcule dans le navigateur les filtres, le tri, la pagination, les moyennes et le tableau de bord ;
- crée, met à jour ou supprime le compte de connexion (`/api/users`) quand l’admin crée, modifie ou supprime un étudiant ou un formateur ;
- décode l’échappement HTML appliqué par le backend (`&amp;` → `&`).

Le détail des correspondances et les points à signaler à l’équipe backend sont dans **[API.md](./API.md)**.

Statuts utilisés (ceux du schéma MongoDB) :
- formation : `ouverte`, `en_cours`, `terminee`, `annulee` ;
- inscription : `active`, `terminee` (une note a été saisie), `annulee` ;
- étudiant : `actif`, `inactif`, `diplome`.

## Comptes de connexion

| Rôle | Email (base MongoDB) | Mot de passe |
|---|---|---|
| Administrateur | `admin@ecole.fr` | `Admin123!` |
| Formateur | `lucas.bernard.f1@ecole.fr` | `Formateur123!` |
| Étudiant | `sarah.guerin.e1@etu.ecole.fr` | `Etudiant123!` |

Tous les formateurs et étudiants de la base ont le même mot de passe selon leur rôle. La page de connexion propose des boutons pour remplir ces comptes en un clic. En mode démo, elle affiche les comptes fictifs et un lien pour réinitialiser les données.

Un étudiant ou un formateur créé depuis l’interface reçoit le mot de passe saisi dans le formulaire, ou `Etudiant123!` / `Formateur123!` par défaut.

L’API limite les connexions à 20 tentatives par quart d’heure : en cas de message « Trop de tentatives », attendez ou redémarrez le backend.

## Fonctionnalités par rôle

**Administrateur**
- Tableau de bord : totaux, prix moyen, note moyenne générale, inscriptions par formation, formations par catégorie, top 5 formations, top 5 étudiants, étudiants par niveau (5 graphiques).
- Étudiants : liste, recherche, filtre par niveau et statut, ajout, consultation (inscriptions et moyenne), modification, suppression.
- Formateurs : liste, recherche, filtre par spécialité, ajout, consultation de leurs formations, modification, suppression (refusée s’il est responsable de formations).
- Formations : catalogue, recherche, filtres (catégorie, statut, prix), tri, création, modification, suppression contrôlée (refusée par le backend tant qu’il reste des inscriptions non annulées).
- Inscriptions : liste, recherche par étudiant, filtre par formation et statut, inscription d’un étudiant, annulation.
- Comptes : liste des comptes, activation/désactivation, création d’administrateurs.

**Formateur**
- Tableau de bord avec la moyenne de chaque formation.
- Mes formations → liste des étudiants inscrits et saisie des notes (0 à 20).

**Étudiant**
- Catalogue avec recherche, filtres et tri, inscription en un clic.
- Mes inscriptions, avec annulation possible tant que la formation n’a pas commencé.
- Mes notes et moyenne générale (graphique).

## Structure du code

```
src/
├── api/
│   ├── client.js        # jeton JWT + gestion des erreurs (bascule démo / backend)
│   ├── services.js      # une fonction par route utilisée par les pages
│   ├── backend/         # adaptateur vers l’API Express du dépôt
│   └── mock/            # faux serveur (mode démo), réutilisé pour filtrer/paginer les données réelles
├── components/          # Layout (menu), ProtectedRoute, composants UI, config Chart.js
├── context/             # AuthContext (session), ToastContext (messages)
├── hooks/useApi.js      # chargement des données + debounce de la recherche
├── pages/               # une page par écran, rangées par module
└── utils/               # constantes, formatage, validation des formulaires
```

## Sécurité côté front (à expliquer à la soutenance)

- **XSS** : React échappe automatiquement tout texte affiché avec `{...}`. C’est l’équivalent de `htmlspecialchars()` en PHP : un nom saisi comme `<script>` s’affiche en texte et n’est jamais exécuté. Le projet n’utilise jamais `dangerouslySetInnerHTML`.
- **Authentification** : après connexion, le backend renvoie un JWT envoyé ensuite dans l’en-tête `Authorization: Bearer <token>`. Une réponse 401 déconnecte automatiquement l’utilisateur.
- **Protection des pages** : `ProtectedRoute` bloque les pages selon le rôle (redirection vers `/login` ou `/403`). C’est un confort d’affichage. La vraie sécurité reste les contrôles du backend sur chaque route.
- **Validation** : chaque formulaire est vérifié côté client (`utils/validation.js`). Le backend doit refaire les mêmes contrôles, car une requête peut être envoyée sans passer par l’interface.
- **Données sensibles** : aucun mot de passe n’est stocké côté front. Dans l’URL, seuls des identifiants et des filtres sont transmis.

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement (rechargement à chaud) |
| `npm run build` | Version de production dans `dist/` |
| `npm run preview` | Prévisualiser la version de production |

## Git

Le dossier est placé dans `frontend/` à la racine du dépôt. Pour le versionner avec le backend et la base :
```bash
git fetch
git checkout -b feature/frontend origin/mix-test   # le dossier frontend/ non suivi est conservé
git add frontend
git commit -m "feat(frontend): interface React branchée sur l'API Express (Etudiant 3)"
git push -u origin feature/frontend
```
Puis ouvrir une pull request vers `dev`. Les dossiers `node_modules/` et `dist/` sont ignorés par `.gitignore`.
