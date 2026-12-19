# Contrat de l’API attendu par le front-end

> **Mise à jour du 19/12/2026 — intégration avec le dépôt.** Le vrai backend (branches `dev` / `mix-test`) n’expose pas exactement ce contrat : il renvoie `{ success, data }`, sans pagination, jointures ni statistiques. Le front s’y adapte tout seul grâce à `src/api/backend/server.js` (voir le tableau de correspondance en fin de document). Ce contrat reste celui que les **pages** utilisent ; les valeurs (statuts, champs, catégories) sont désormais celles du schéma MongoDB.

Ce document liste les routes que le front appelle. Le backend Node.js/Express doit les exposer sous le préfixe **`/api`**, sur le port **3000** par défaut.

Le faux serveur `src/api/mock/server.js` implémente exactement ce contrat : il peut servir de référence pour les réponses et les messages d’erreur.

## Conventions

- Format JSON en entrée et en sortie.
- Authentification : en-tête `Authorization: Bearer <JWT>` sur toutes les routes sauf `POST /auth/login`.
- Identifiants MongoDB renvoyés en chaîne dans `_id`. Les références sont nommées `etudiantId`, `formateurId`, `formationId`.
- Dates au format `AAAA-MM-JJ`.
- **Erreurs** : code HTTP adapté et corps `{ "message": "Texte lisible en français" }`. Le front affiche ce message tel quel.
  - `400` données invalides · `401` non connecté ou jeton expiré · `403` rôle non autorisé · `404` introuvable · `409` conflit avec une règle de gestion.
- **Listes paginées** : paramètres `page` (défaut 1) et `limit`. Réponse :
  ```json
  { "data": [ ... ], "total": 100, "page": 1, "pages": 7, "limit": 15 }
  ```

## Authentification

| Méthode | Route | Rôles | Corps / réponse |
|---|---|---|---|
| POST | `/auth/login` | public | `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | tous | → `user` |
| POST | `/auth/logout` | tous | → `{ message }` |

Objet `user` (sans le mot de passe) :
```json
{ "_id": "...", "nom": "Morel", "prenom": "Rose", "email": "...", "role": "admin|formateur|etudiant",
  "actif": true, "formateurId": "...", "etudiantId": "..." }
```
`formateurId` est présent si le rôle est `formateur`, `etudiantId` si le rôle est `etudiant`.

## Statistiques

`GET /stats` (admin) :
```json
{
  "totaux": { "etudiants": 100, "formateurs": 20, "formations": 30, "inscriptions": 200 },
  "inscriptionsParFormation": [{ "_id": "...", "titre": "...", "count": 12 }],
  "formationsParCategorie": [{ "categorie": "Data & IA", "count": 5 }],
  "etudiantsParNiveau": [{ "niveau": "L1", "count": 22 }],
  "prixMoyen": 1268.33,
  "noteMoyenne": 11.32,
  "topFormations": [{ "_id": "...", "titre": "...", "count": 12 }],
  "topEtudiants": [{ "_id": "...", "nom": "...", "prenom": "...", "niveau": "L3", "moyenne": 18.8, "nbNotes": 1 }]
}
```
Pipelines suggérés : `$group` + `$sort` + `$limit` pour les tops, `$lookup` + `$unwind` vers `formations` ou `etudiants` pour récupérer les titres et les noms.

## Étudiants (admin)

| Méthode | Route | Détail |
|---|---|---|
| GET | `/etudiants?search=&niveau=&statut=&page=&limit=` | `search` porte sur nom, prénom et email (regex insensible à la casse) |
| GET | `/etudiants/:id` | |
| GET | `/etudiants/:id/inscriptions` | → `{ inscriptions: [Inscription enrichie], moyenne }` |
| POST | `/etudiants` | `{ nom, prenom, email, niveau, statut, password? }` → crée aussi le compte utilisateur |
| PUT | `/etudiants/:id` | `{ nom, prenom, email, niveau, statut }` |
| DELETE | `/etudiants/:id` | supprime aussi ses inscriptions et son compte |

Étudiant : `{ _id, nom, prenom, email, niveau: "L1|L2|L3|M1|M2", dateCreation, statut: "actif|inactif|diplome" }`.
Email unique → `409` si déjà utilisé.

## Formateurs (admin)

| Méthode | Route | Détail |
|---|---|---|
| GET | `/formateurs?search=&specialite=&statut=&page=&limit=` | chaque élément contient aussi `nbFormations` |
| GET | `/formateurs/:id` | |
| GET | `/formateurs/:id/formations` | → `[Formation enrichie]` |
| POST | `/formateurs` | `{ nom, prenom, email, specialite, statut, password? }` |
| PUT | `/formateurs/:id` | |
| DELETE | `/formateurs/:id` | `409` s’il est responsable d’au moins une formation |

## Formations

| Méthode | Route | Rôles | Détail |
|---|---|---|---|
| GET | `/formations?search=&categorie=&statut=&prixMin=&prixMax=&formateur=&sort=&page=&limit=` | tous | `sort` ∈ `dateDebut`, `-dateDebut`, `titre`, `prix`, `-prix`, `-placesRestantes` (`-` = décroissant) |
| GET | `/formations/:id` | tous | Formation enrichie |
| GET | `/formations/:id/etudiants` | admin, formateur responsable | → `[Inscription enrichie]` (`403` si le formateur n’est pas responsable) |
| POST | `/formations` | admin | |
| PUT | `/formations/:id` | admin | `409` si `capaciteMax` devient inférieure au nombre d’inscrits |
| DELETE | `/formations/:id` | admin | `409` s’il existe des inscriptions. `?force=true` supprime la formation et ses inscriptions |

Corps POST/PUT :
```json
{ "titre": "", "description": "", "categorie": "", "prix": 700, "dureeHeures": 14, "capaciteMax": 30,
  "formateurId": "...", "dateDebut": "2027-05-21", "dateFin": "2027-08-07", "statut": "ouverte|en_cours|terminee|annulee" }
```
**Formation enrichie** = ces champs + `_id`, `formateur: { _id, nom, prenom, email }`, `nbInscrits` (inscriptions non annulées), `placesRestantes`, `moyenne` (ou `null`).

Catégories (celles de `db/02_seed.js`) : `Bases de données`, `Développement web`, `Data & IA`, `Réseaux & Sécurité`, `Cloud & DevOps`, `Gestion & Management`, `Marketing & Design`, `Langues`.

## Inscriptions

| Méthode | Route | Rôles | Détail |
|---|---|---|---|
| GET | `/inscriptions?search=&etudiant=&formation=&statut=&page=&limit=` | admin | `search` porte sur le nom ou l’email de l’étudiant |
| POST | `/inscriptions` | admin, étudiant | admin : `{ etudiantId, formationId }` ; étudiant : `{ formationId }` (l’étudiant vient du JWT) |
| PATCH | `/inscriptions/:id/annuler` | admin, étudiant (la sienne) | l’étudiant ne peut annuler que si la formation n’a pas commencé |
| PATCH | `/inscriptions/:id/note` | admin, formateur responsable | `{ note }` entre 0 et 20, ou `null` |

Règles à appliquer côté backend (réponse `409` ou `400`) :
- pas deux inscriptions non annulées du même étudiant à la même formation (index unique composé `{ etudiantId, formationId }` conseillé) ;
- capacité maximale non dépassée ;
- formation au statut `ouverte` et étudiant `actif` ;
- note comprise entre 0 et 20 ;
- un formateur ne note que les inscrits de ses propres formations.

**Inscription enrichie** :
```json
{ "_id": "...", "etudiantId": "...", "formationId": "...", "dateInscription": "2027-04-16",
  "statut": "active|terminee|annulee", "note": 15.5,
  "etudiant": { "_id": "...", "nom": "", "prenom": "", "email": "", "niveau": "L2" },
  "formation": { "_id": "...", "titre": "", "categorie": "", "dateDebut": "", "dateFin": "", "formateurId": "..." } }
```

## Espace personnel (l’identité vient du JWT)

| Méthode | Route | Rôle | Réponse |
|---|---|---|---|
| GET | `/me/inscriptions` | étudiant | `[Inscription enrichie]` |
| GET | `/me/notes` | étudiant | `{ notes: [Inscription enrichie notée], moyenne }` : uniquement ses propres notes |
| GET | `/me/formations` | formateur | `[Formation enrichie]` |

## Comptes utilisateurs (admin)

| Méthode | Route | Détail |
|---|---|---|
| GET | `/utilisateurs?search=&role=&page=&limit=` | sans les mots de passe |
| POST | `/utilisateurs` | `{ nom, prenom, email, password, role: "admin" }` (mot de passe hashé avec bcrypt) |
| PATCH | `/utilisateurs/:id` | `{ actif }` et/ou `{ password }`. Interdit de se désactiver soi-même |
| DELETE | `/utilisateurs/:id` | comptes admin uniquement, pas son propre compte |

Mot de passe accepté : 8 caractères minimum, avec au moins une majuscule et un chiffre.

## Correspondance avec le backend réel (`src/api/backend/server.js`)

| Route du front | Ce que fait l’adaptateur avec l’API Express |
|---|---|
| Toutes les lectures (`GET`) | Charge `/formations`, `/formateurs`, `/inscriptions` et, selon le rôle, `/etudiants` (ou `/etudiants/:id` pour un étudiant) et `/users` (admin). Filtres, tri, pagination, jointures et `/stats` sont calculés dans le navigateur. Cache de 60 s, vidé après chaque écriture. |
| `POST /auth/login`, `GET /auth/me` | `POST /auth/login`, `GET /auth/me`, puis `GET /etudiants/:refId` ou `/formateurs/:refId` pour le nom. `refId` → `etudiantId` / `formateurId`, `statut` → `actif`. |
| `POST /etudiants`, `POST /formateurs` | Même route, puis `POST /users` (rôle, `refId`, mot de passe saisi ou `Etudiant123!` / `Formateur123!`). |
| `PUT /etudiants/:id`, `PUT /formateurs/:id` | Même route, puis `PATCH /users/:id { statut }` si l’état du compte doit changer. |
| `DELETE /etudiants/:id`, `DELETE /formateurs/:id` | Même route, puis `DELETE /users/:id` du compte lié. |
| `DELETE /formations/:id` | Même route ; pas de suppression forcée (le backend refuse s’il reste des inscriptions non annulées). |
| `PATCH /inscriptions/:id/annuler` | Même route ; pour un étudiant, le front refuse si la formation a commencé. |
| `PATCH /inscriptions/:id/note` | Même route ; une note vide est refusée (l’API n’accepte pas `null`). |
| `/utilisateurs` | `/users` ; `{ actif }` → `{ statut }`. Changer le mot de passe d’un autre compte n’est pas possible avec l’API actuelle. |

Points à signaler à l’équipe backend :
- `DELETE /etudiants/:id` supprime les inscriptions mais ne décrémente pas `nbInscrits` des formations concernées, et ne supprime pas le compte utilisateur (le front le fait).
- Modifier l’email d’un étudiant ou d’un formateur ne change pas l’email de son compte de connexion (aucune route ne le permet).
- Les chaînes sont échappées en HTML à l’enregistrement (`Data & IA` devient `Data &amp; IA`) : les filtres `?categorie=` côté serveur ne trouvent plus ces valeurs. Le front filtre lui-même et décode l’affichage.
- Limite de 300 requêtes / 15 min par IP sur `/api` : vite atteinte en développement sans le cache du front.
