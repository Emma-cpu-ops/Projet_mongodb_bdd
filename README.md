# École+ — Plateforme de Gestion de Formations (Master 1 MongoDB)

Application web complète développée en **JavaScript** (**MongoDB** · **Node.js / Express** · **React / Vite**) pour gérer une école : utilisateurs, étudiants, formateurs, formations, inscriptions, notes et statistiques.

**Dépôt Git** : https://github.com/Emma-cpu-ops/Projet_mongodb_bdd.git

---

## Prérequis

- **Node.js** (v18+ recommandé, testé avec v20) et **npm**
- **MongoDB Community Server** (local sur le port `27017`)
- **`mongosh`** (shell MongoDB)

---

## Installation et lancement complet

### 1. Base de données MongoDB (`db/` — Étudiant 1)
```bash
cd db
bash run_all.sh
```
Crée la base `ecole_formation` (5 collections, validateurs `$jsonSchema`, index) et insère **100 étudiants**, **20 formateurs**, **30 formations**, **250 inscriptions** et **121 comptes utilisateurs**, puis lance `06_verification.js`.

### 2. Backend Express (`src/`, `server.js` — Étudiant 2)
Dans un premier terminal, à la racine du projet :
```bash
npm install
cp .env.example .env
npm run dev
```
Le serveur API démarre sur `http://localhost:3000`.

### 3. Frontend React + Vite (`frontend/` — Étudiant 3)
Dans un second terminal :
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
L'interface démarre sur `http://localhost:5173` (proxy automatique `/api` → `http://localhost:3000`).

---

## Comptes de démonstration

| Rôle | Email | Mot de passe |
| :--- | :--- | :--- |
| **Administrateur** | `admin@ecole.fr` | `Admin123!` |
| **Formateur** | `lucas.bernard.f1@ecole.fr` | `Formateur123!` |
| **Étudiant** | `sarah.guerin.e1@etu.ecole.fr` | `Etudiant123!` |

*(Tous les formateurs `...f1` à `...f20@ecole.fr` utilisent `Formateur123!`, tous les étudiants `...e1` à `...e100@etu.ecole.fr` utilisent `Etudiant123!`.)*

---

## Tests et vérifications

- **Tests backend (unitaires & intégration)** : `npm test`
- **Build frontend** : `npm --prefix frontend run build`
- **Contrôle d'intégrité MongoDB** : `mongosh --file db/06_verification.js`
- **Benchmark index (`COLLSCAN` vs `IXSCAN`)** : `mongosh --file db/05_index_performance.js`

---

## Livrables et documentation (`docs/`)

- `docs/Livrables_Diagrammes.md` — Diagramme des cas d'utilisation, modèle de données MongoDB (`erDiagram`) et comptes de démonstration.
- `docs/Rapport_Technique_Master1_MongoDB.md` — Rapport technique complet couvrant les 12 sections demandées par le cahier des charges.
- `docs/Presentation_Soutenance.html` — Support de présentation interactif pour la soutenance (navigation au clavier `←` / `→`, imprimable en PDF).
- `docs/Partie_Etudiant1_Modelisation_Rapport_Soutenance.md` — Note détaillée de modélisation et performances MongoDB.
