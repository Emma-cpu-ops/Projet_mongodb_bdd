# Livrables — Diagrammes, Modèle de données & Comptes de démonstration

> **Dépôt Git du projet** : https://github.com/Emma-cpu-ops/Projet_mongodb_bdd.git  
> **Branche d'intégration complète** : `mix-test` (Étudiant 1 `db/` + Étudiant 2 `src/` + Étudiant 3 `frontend/`)

---

## 1. Diagramme des cas d'utilisation

```mermaid
flowchart LR
    subgraph Acteurs
        A["Administrateur"]
        F["Formateur"]
        E["Étudiant"]
    end

    subgraph Plateforme["Plateforme École+ (MongoDB / Express / React)"]
        UC1(("S'authentifier / Se déconnecter"))
        UC2(("Gérer les comptes utilisateurs"))
        UC3(("Gérer les étudiants (CRUD, filtre niveau)"))
        UC4(("Gérer les formateurs (CRUD, formations)"))
        UC5(("Gérer les formations (CRUD, recherche, tri)"))
        UC6(("Gérer toutes les inscriptions"))
        UC7(("Consulter le tableau de bord et les statistiques"))
        UC8(("Consulter ses formations et inscrits"))
        UC9(("Attribuer / modifier une note (0 à 20)"))
        UC10(("Rechercher / consulter le catalogue"))
        UC11(("S'inscrire à une formation"))
        UC12(("Annuler son inscription"))
        UC13(("Consulter ses notes et sa moyenne"))
    end

    A --> UC1
    A --> UC2
    A --> UC3
    A --> UC4
    A --> UC5
    A --> UC6
    A --> UC7

    F --> UC1
    F --> UC8
    F --> UC9
    F --> UC10

    E --> UC1
    E --> UC10
    E --> UC11
    E --> UC12
    E --> UC13
```

---

## 2. Modèle de données MongoDB (`ecole_formation`)

```mermaid
erDiagram
    UTILISATEURS {
        ObjectId _id PK
        string email UK
        string motDePasse "Hash bcrypt"
        string role "admin | formateur | etudiant"
        ObjectId refId "Réf vers etudiants._id ou formateurs._id (null si admin)"
        string statut "actif | inactif"
        date dateCreation
        date derniereConnexion
    }

    ETUDIANTS {
        ObjectId _id PK
        string nom
        string prenom
        string email UK
        string niveau "L1 | L2 | L3 | M1 | M2"
        string statut "actif | inactif | diplome"
        date dateCreation
        object contact "Imbriqué : { telephone, ville }"
    }

    FORMATEURS {
        ObjectId _id PK
        string nom
        string prenom
        string email UK
        string specialite
        string statut "actif | inactif"
    }

    FORMATIONS {
        ObjectId _id PK
        string titre
        string description
        string categorie
        number prix
        number dureeHeures
        number capaciteMax
        number nbInscrits "Compteur dénormalisé"
        ObjectId formateurId FK
        date dateDebut
        date dateFin
        string statut "ouverte | en_cours | terminee | annulee"
        array tags "Tableau imbriqué de chaînes"
    }

    INSCRIPTIONS {
        ObjectId _id PK
        ObjectId etudiantId FK
        ObjectId formationId FK
        date dateInscription
        string statut "active | terminee | annulee"
        number note "0 à 20 ou null"
        date dateNote
    }

    UTILISATEURS ||--o| ETUDIANTS : "refId (si etudiant)"
    UTILISATEURS ||--o| FORMATEURS : "refId (si formateur)"
    FORMATEURS ||--o{ FORMATIONS : "responsable de"
    ETUDIANTS ||--o{ INSCRIPTIONS : "effectue"
    FORMATIONS ||--o{ INSCRIPTIONS : "reçoit"
```

---

## 3. Comptes de démonstration (générés par `db/02_seed.js`)

| Rôle | Email | Mot de passe | Périmètre |
| :--- | :--- | :--- | :--- |
| **Administrateur** | `admin@ecole.fr` | `Admin123!` | Accès complet (CRUD, comptes, statistiques globales) |
| **Formateur** | `lucas.bernard.f1@ecole.fr` | `Formateur123!` | Ses formations, étudiants inscrits, saisie des notes |
| **Étudiant** | `sarah.guerin.e1@etu.ecole.fr` | `Etudiant123!` | Catalogue, ses inscriptions, ses notes et moyenne |

> Tous les formateurs (`...f1` à `...f20@ecole.fr`) ont le mot de passe `Formateur123!` et tous les étudiants (`...e1` à `...e100@etu.ecole.fr`) ont `Etudiant123!`.
