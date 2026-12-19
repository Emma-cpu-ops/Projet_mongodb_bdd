import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import { USE_MOCK } from '../api/client';

const MENUS = {
  admin: [
    { to: '/', icon: 'speedometer2', label: 'Tableau de bord', end: true },
    { to: '/etudiants', icon: 'people', label: 'Étudiants' },
    { to: '/formateurs', icon: 'person-video3', label: 'Formateurs' },
    { to: '/formations', icon: 'journal-bookmark', label: 'Formations' },
    { to: '/inscriptions', icon: 'card-checklist', label: 'Inscriptions' },
    { to: '/utilisateurs', icon: 'shield-lock', label: 'Comptes' },
  ],
  formateur: [
    { to: '/', icon: 'speedometer2', label: 'Tableau de bord', end: true },
    { to: '/mes-formations', icon: 'easel', label: 'Mes formations' },
    { to: '/formations', icon: 'journal-bookmark', label: 'Catalogue' },
  ],
  etudiant: [
    { to: '/', icon: 'speedometer2', label: 'Tableau de bord', end: true },
    { to: '/formations', icon: 'search', label: 'Formations' },
    { to: '/mes-inscriptions', icon: 'card-checklist', label: 'Mes inscriptions' },
    { to: '/mes-notes', icon: 'award', label: 'Mes notes' },
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [menuUser, setMenuUser] = useState(false);
  const items = MENUS[user.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-vh-100 d-flex flex-column bg-body-tertiary">
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm sticky-top">
        <div className="container-fluid px-lg-4">
          <NavLink className="navbar-brand fw-bold" to="/">
            <i className="bi bi-mortarboard-fill me-2" />École+
          </NavLink>
          <button className="navbar-toggler" type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <span className="navbar-toggler-icon" />
          </button>
          <div className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
            <ul className="navbar-nav me-auto">
              {items.map((it) => (
                <li className="nav-item" key={it.to}>
                  <NavLink to={it.to} end={it.end} className="nav-link" onClick={() => setOpen(false)}>
                    <i className={`bi bi-${it.icon} me-1`} />{it.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="dropdown">
              <button className="btn btn-primary dropdown-toggle d-flex align-items-center" onClick={() => setMenuUser((m) => !m)}>
                <span className="avatar me-2">{(user.prenom || user.nom)?.[0]}{user.prenom ? user.nom?.[0] : ''}</span>
                <span className="text-start lh-sm">
                  <span className="d-block small fw-semibold">{user.prenom} {user.nom}</span>
                  <span className="d-block small opacity-75">{ROLES[user.role]}</span>
                </span>
              </button>
              {menuUser && (
                <ul className="dropdown-menu dropdown-menu-end show" onMouseLeave={() => setMenuUser(false)}>
                  <li><span className="dropdown-item-text small text-muted">{user.email}</span></li>
                  <li><hr className="dropdown-divider" /></li>
                  <li>
                    <button className="dropdown-item text-danger" onClick={handleLogout}>
                      <i className="bi bi-box-arrow-right me-2" />Se déconnecter
                    </button>
                  </li>
                </ul>
              )}
            </div>
          </div>
        </div>
      </nav>

      {USE_MOCK && (
        <div className="bg-warning-subtle text-warning-emphasis small text-center py-1">
          <i className="bi bi-database-exclamation me-1" />
          Mode démonstration : données fictives stockées dans le navigateur (VITE_USE_MOCK=true)
        </div>
      )}

      <main className="container-xl py-4 flex-grow-1">
        <Outlet />
      </main>

      
    </div>
  );
}
