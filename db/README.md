# Partie « Base de données MongoDB » 
Projet Master 1 : plateforme de gestion d'école (étudiants, formateurs, formations, inscriptions).
Cette partie est indépendante du langage choisi par le groupe : tout est en scripts `mongosh`.

## Prérequis
- MongoDB Community Server (6.0 ou plus récent) lancé en local (port 27017)
- `mongosh` (shell MongoDB) : https://www.mongodb.com/try/download/shell

## Installation et peuplement (une seule commande)
```bash
cd db
./run_all.sh                       # Linux / macOS / Git Bash
# ou, à la main, sous Windows :
mongosh --file 01_schema_indexes.js
mongosh --file 02_seed.js
mongosh --file 06_verification.js
```
Base créée : `ecole_formation` (5 collections : utilisateurs, etudiants, formateurs, formations, inscriptions).
Volumes : 100 étudiants, 20 formateurs, 30 formations, 250 inscriptions, 121 comptes. Le peuplement est reproductible (graine fixe).

## Comptes de démonstration
| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | admin@ecole.fr | Admin123! |
| Formateur | lucas.bernard.f1@ecole.fr | Formateur123! |
| Étudiant | sarah.guerin.e1@etu.ecole.fr | Etudiant123! |

Tous les formateurs (`...f1` à `...f20@ecole.fr`) ont le mot de passe `Formateur123!`, tous les étudiants (`...e1` à `...e100@etu.ecole.fr`) ont `Etudiant123!`.
Les mots de passe sont stockés en **bcrypt** (`$2b$`, coût 10), compatible PHP `password_verify`, Node `bcrypt`/`bcryptjs`, Python `bcrypt`, Spring `BCryptPasswordEncoder`.

## Contenu du dossier `db/`
| Fichier | Rôle |
|---|---|
| `01_schema_indexes.js` | Collections, validateurs `$jsonSchema`, index |
| `02_seed.js` | Peuplement automatique + comptes de démo |
| `03_crud_services.js` | CRUD, opérateurs, fonctions « règles de gestion » (inscription, annulation, note, suppression contrôlée) |
| `04_aggregations.js` | Pipelines (`$match $group $project $sort $limit $lookup $unwind`) et statistiques du tableau de bord |
| `05_index_performance.js` | `explain("executionStats")` : COLLSCAN vs IXSCAN |
| `06_verification.js` | Contrôle d'intégrité des données (doit afficher uniquement OK) |
| `run_all.sh` | Lance 01 + 02 + 06 |

## Pour les collègues
- **Étudiant 2 (backend)** : les fonctions de `03_crud_services.js` et `04_aggregations.js` sont la logique MongoDB à reproduire dans votre langage (mêmes filtres, mêmes `updateOne` atomiques).
- **Étudiant 3 (interface)** : `tableauDeBord()` dans `04_aggregations.js` liste tout ce qu'il faut pour les graphiques (inscriptions par formation, formations par catégorie, top 5, etc.).
