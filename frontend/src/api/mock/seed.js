// Génère un jeu de données de démonstration conforme au volume minimum du cahier des charges :
// 100 étudiants, 20 formateurs, 30 formations, 200 inscriptions, plusieurs rôles.
// Les statuts et les noms de champs sont ceux du schéma MongoDB du projet.
import { NIVEAUX, CATEGORIES, SPECIALITES } from '../../utils/constants';

const PRENOMS = ['Lucas', 'Emma', 'Hugo', 'Léa', 'Louis', 'Chloé', 'Nathan', 'Manon', 'Gabriel', 'Camille',
  'Jules', 'Sarah', 'Arthur', 'Inès', 'Adam', 'Jade', 'Raphaël', 'Louise', 'Mohamed', 'Lina', 'Yanis',
  'Zoé', 'Noah', 'Ambre', 'Ethan', 'Alice', 'Théo', 'Rose', 'Rayan', 'Anna', 'Moussa', 'Aïcha'];
const NOMS = ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy',
  'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'David', 'Bertrand', 'Roux', 'Vincent',
  'Fournier', 'Morel', 'Girard', 'André', 'Mercier', 'Dupont', 'Lambert', 'Bonnet', 'François',
  'Martinez', 'Diallo', 'Nguyen', 'Benali', 'Traoré', 'Haddad'];

// Même catalogue que la vraie base (db/02_seed.js)
const TITRES = {
  'Bases de données': ['MongoDB : des bases à l’agrégation', 'SQL avancé et optimisation', 'Modélisation de données NoSQL', 'PostgreSQL pour développeurs'],
  'Développement web': ['Développement web avec PHP et Laravel', 'JavaScript moderne et Node.js', 'React : créer des interfaces dynamiques', 'API REST avec Express'],
  'Data & IA': ['Python pour la data', 'Machine Learning : introduction', 'Deep Learning avec TensorFlow', 'Visualisation de données'],
  'Réseaux & Sécurité': ['Réseaux : TCP/IP et routage', 'Cybersécurité : les fondamentaux', 'Tests d’intrusion éthiques', 'Sécurité des applications web'],
  'Cloud & DevOps': ['Docker et conteneurs', 'CI/CD avec GitLab', 'Cloud AWS : architecture', 'Kubernetes pour débutants'],
  'Gestion & Management': ['Gestion de projet Agile', 'Management d’équipe', 'Finance pour non-financiers'],
  'Marketing & Design': ['Marketing digital et SEO', 'Community management', 'Design UX/UI avec Figma'],
  'Langues': ['Anglais professionnel', 'Espagnol débutant', 'Communication orale et prise de parole', 'Portfolio et recherche d’emploi'],
};

const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const addDays = (iso, days) => {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export const DEMO_PASSWORDS = {
  admin: 'Admin123!',
  formateur: 'Formateur123!',
  etudiant: 'Etudiant123!',
};

export function generateDb() {
  let seed = 20261218;
  const r = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const pick = (a) => a[Math.floor(r() * a.length)];
  const int = (a, b) => a + Math.floor(r() * (b - a + 1));
  let n = 0;
  const oid = () => (++n).toString(16).padStart(24, '0');
  const today = new Date().toISOString().slice(0, 10);

  // Étudiants
  const etudiants = Array.from({ length: 100 }, (_, i) => {
    const prenom = pick(PRENOMS);
    const nom = pick(NOMS);
    return {
      _id: oid(),
      nom,
      prenom,
      email: `${slug(prenom)}.${slug(nom)}${i + 1}@etudiant.ecole.fr`,
      niveau: pick(NIVEAUX),
      dateCreation: addDays('2025-09-01', int(0, 450)),
      statut: r() < 0.9 ? 'actif' : pick(['inactif', 'diplome']),
    };
  });

  // Formateurs
  const formateurs = Array.from({ length: 20 }, (_, i) => {
    const prenom = pick(PRENOMS);
    const nom = pick(NOMS);
    return {
      _id: oid(),
      nom,
      prenom,
      email: `${slug(prenom)}.${slug(nom)}${i + 1}@formateur.ecole.fr`,
      specialite: SPECIALITES[i % SPECIALITES.length],
      statut: r() < 0.9 ? 'actif' : 'inactif',
    };
  });

  // Formations (30, réparties sur les 8 catégories)
  const formations = [];
  CATEGORIES.forEach((categorie) => {
    TITRES[categorie].forEach((titre) => {
      const candidats = formateurs.filter((f) => f.statut === 'actif');
      const dateDebut = addDays('2026-04-01', int(0, 420));
      const dateFin = addDays(dateDebut, int(10, 90));
      const dureeHeures = int(2, 10) * 6;
      formations.push({
        _id: oid(),
        titre,
        description: `Formation « ${titre} » : cours théoriques, travaux pratiques et projet final encadré (${dureeHeures} h).`,
        categorie,
        prix: int(4, 50) * 50,
        dureeHeures,
        capaciteMax: int(12, 30),
        formateurId: pick(candidats.length ? candidats : formateurs)._id,
        dateDebut,
        dateFin,
        statut: dateFin < today ? 'terminee' : dateDebut <= today ? 'en_cours' : r() < 0.08 ? 'annulee' : 'ouverte',
      });
    });
  });

  // Inscriptions (200) : pas de doublon, capacité respectée
  const inscriptions = [];
  const actifs = etudiants.filter((e) => e.statut === 'actif');
  let guard = 0;
  while (inscriptions.length < 200 && guard++ < 10000) {
    const e = pick(actifs);
    const f = pick(formations);
    if (inscriptions.some((i) => i.etudiantId === e._id && i.formationId === f._id)) continue;
    const nb = inscriptions.filter((i) => i.formationId === f._id && i.statut !== 'annulee').length;
    if (nb >= f.capaciteMax) continue;
    const annulee = r() < 0.08;
    const commencee = f.dateDebut <= today;
    inscriptions.push({
      _id: oid(),
      etudiantId: e._id,
      formationId: f._id,
      dateInscription: addDays(f.dateDebut, -int(5, 60)),
      statut: annulee ? 'annulee' : f.statut === 'terminee' ? 'terminee' : 'active',
      note: !annulee && commencee && r() < 0.85 ? int(12, 36) / 2 : null,
    });
  }

  // Comptes utilisateurs (mot de passe en clair UNIQUEMENT dans ce mock ;
  // le vrai backend stocke un hash bcrypt)
  const utilisateurs = [
    { _id: oid(), nom: 'Admin', prenom: 'Super', email: 'admin@ecole.fr', password: DEMO_PASSWORDS.admin, role: 'admin', actif: true },
    { _id: oid(), nom: 'Durand', prenom: 'Claire', email: 'direction@ecole.fr', password: DEMO_PASSWORDS.admin, role: 'admin', actif: true },
    ...formateurs.map((f) => ({ _id: oid(), nom: f.nom, prenom: f.prenom, email: f.email, password: DEMO_PASSWORDS.formateur, role: 'formateur', formateurId: f._id, actif: true })),
    ...etudiants.map((e) => ({ _id: oid(), nom: e.nom, prenom: e.prenom, email: e.email, password: DEMO_PASSWORDS.etudiant, role: 'etudiant', etudiantId: e._id, actif: true })),
  ];

  return { etudiants, formateurs, formations, inscriptions, utilisateurs };
}
