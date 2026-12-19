import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/dashboards/Dashboard';
import EtudiantsList from './pages/etudiants/EtudiantsList';
import EtudiantForm from './pages/etudiants/EtudiantForm';
import EtudiantDetail from './pages/etudiants/EtudiantDetail';
import FormateursList from './pages/formateurs/FormateursList';
import FormateurForm from './pages/formateurs/FormateurForm';
import FormateurDetail from './pages/formateurs/FormateurDetail';
import FormationsList from './pages/formations/FormationsList';
import FormationForm from './pages/formations/FormationForm';
import FormationDetail from './pages/formations/FormationDetail';
import InscriptionsList from './pages/inscriptions/InscriptionsList';
import InscriptionForm from './pages/inscriptions/InscriptionForm';
import UtilisateursList from './pages/utilisateurs/UtilisateursList';
import MesInscriptions from './pages/etudiant/MesInscriptions';
import MesNotes from './pages/etudiant/MesNotes';
import MesFormations from './pages/formateur/MesFormations';
import CalendrierFormations from './pages/calendrier/CalendrierFormations';

function ErrorPage({ code, text }) {
  return (
    <div className="text-center py-5">
      <div className="display-3 fw-bold text-primary">{code}</div>
      <p className="lead text-muted">{text}</p>
      <Link to="/" className="btn btn-primary">Retour au tableau de bord</Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />

        {/* Catalogue et calendrier : accessibles à tous les rôles connectés */}
        <Route path="formations" element={<FormationsList />} />
        <Route path="formations/:id" element={<FormationDetail />} />
        <Route path="calendrier" element={<CalendrierFormations />} />

        {/* Administrateur */}
        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="etudiants" element={<EtudiantsList />} />
          <Route path="etudiants/nouveau" element={<EtudiantForm />} />
          <Route path="etudiants/:id" element={<EtudiantDetail />} />
          <Route path="etudiants/:id/modifier" element={<EtudiantForm />} />
          <Route path="formateurs" element={<FormateursList />} />
          <Route path="formateurs/nouveau" element={<FormateurForm />} />
          <Route path="formateurs/:id" element={<FormateurDetail />} />
          <Route path="formateurs/:id/modifier" element={<FormateurForm />} />
          <Route path="formations/nouvelle" element={<FormationForm />} />
          <Route path="formations/:id/modifier" element={<FormationForm />} />
          <Route path="inscriptions" element={<InscriptionsList />} />
          <Route path="inscriptions/nouvelle" element={<InscriptionForm />} />
          <Route path="utilisateurs" element={<UtilisateursList />} />
        </Route>

        {/* Formateur */}
        <Route element={<ProtectedRoute roles={['formateur']} />}>
          <Route path="mes-formations" element={<MesFormations />} />
        </Route>

        {/* Étudiant */}
        <Route element={<ProtectedRoute roles={['etudiant']} />}>
          <Route path="mes-inscriptions" element={<MesInscriptions />} />
          <Route path="mes-notes" element={<MesNotes />} />
        </Route>

        <Route path="403" element={<ErrorPage code="403" text="Vous n’avez pas accès à cette page." />} />
        <Route path="*" element={<ErrorPage code="404" text="Page introuvable." />} />
      </Route>
    </Routes>
  );
}
