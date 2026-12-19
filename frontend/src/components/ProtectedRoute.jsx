import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader } from './ui';

// Protège une route : utilisateur connecté obligatoire, et rôle autorisé si "roles" est fourni.
// Attention : c'est un confort d'affichage. La vraie protection est faite par le backend.
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loader text="Vérification de la session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/403" replace />;
  return children || <Outlet />;
}
