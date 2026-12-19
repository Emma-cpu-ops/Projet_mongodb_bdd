import { useAuth } from '../../context/AuthContext';
import AdminDashboard from './AdminDashboard';
import FormateurDashboard from './FormateurDashboard';
import EtudiantDashboard from './EtudiantDashboard';

export default function Dashboard() {
  const { user } = useAuth();
  if (user.role === 'admin') return <AdminDashboard />;
  if (user.role === 'formateur') return <FormateurDashboard />;
  return <EtudiantDashboard />;
}
