import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import { USE_MOCK } from '../api/client';
import NotificationsBell from './NotificationsBell';

const MENUS = {
  admin: [
    { section: 'Pilotage', items: [
      { to: '/', icon: 'grid', label: 'Tableau de bord', end: true },
      { to: '/calendrier', icon: 'calendar3', label: 'Calendrier' },
    ]},
    { section: 'Gestion', items: [
      { to: '/etudiants', icon: 'people', label: 'Étudiants' },
      { to: '/formateurs', icon: 'person-video3', label: 'Formateurs' },
      { to: '/formations', icon: 'journal-bookmark', label: 'Formations' },
      { to: '/inscriptions', icon: 'card-checklist', label: 'Inscriptions' },
    ]},
    { section: 'Administration', items: [
      { to: '/utilisateurs', icon: 'shield-lock', label: 'Comptes & rôles' },
    ]},
  ],
  formateur: [
    { section: 'Espace formateur', items: [
      { to: '/', icon: 'grid', label: 'Tableau de bord', end: true },
      { to: '/mes-formations', icon: 'easel', label: 'Mes formations' },
      { to: '/formations', icon: 'journal-bookmark', label: 'Catalogue' },
      { to: '/calendrier', icon: 'calendar3', label: 'Calendrier' },
    ]},
  ],
  etudiant: [
    { section: 'Espace étudiant', items: [
      { to: '/', icon: 'grid', label: 'Tableau de bord', end: true },
      { to: '/formations', icon: 'search', label: 'Catalogue' },
      { to: '/calendrier', icon: 'calendar3', label: 'Calendrier' },
      { to: '/mes-inscriptions', icon: 'card-checklist', label: 'Mes inscriptions' },
      { to: '/mes-notes', icon: 'award', label: 'Mes notes' },
    ]},
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const groups = MENUS[user.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      {open && <div className="sidebar-backdrop d-lg-none" onClick={() => setOpen(false)} />}

      <aside className={`app-sidebar ${open ? 'open' : ''}`}>
        <NavLink to="/" className="sidebar-brand" onClick={() => setOpen(false)}>
          <span className="brand-mark"><i className="bi bi-mortarboard" /></span>
          <span>École+</span>
        </NavLink>

        <nav className="sidebar-nav" aria-label="Navigation principale">
          {groups.map((g) => (
            <div key={g.section}>
              <div className="sidebar-section">{g.section}</div>
              {g.items.map((it) => (
                <NavLink
                  key={it.to}
                  to={it.to}
                  end={it.end}
                  className="side-link"
                  onClick={() => setOpen(false)}
                >
                  <i className={`bi bi-${it.icon}`} />
                  <span>{it.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="d-flex align-items-center gap-2 mb-2">
            <span className="avatar">
              {(user.prenom || user.nom)?.[0]}{user.prenom ? user.nom?.[0] : ''}
            </span>
            <div className="min-w-0 lh-sm">
              <div className="small fw-semibold text-truncate">{user.prenom} {user.nom}</div>
              <div className="text-muted" style={{ fontSize: '0.73rem' }}>{ROLES[user.role]}</div>
            </div>
          </div>
          <button type="button" className="btn btn-light btn-sm w-100 text-start text-danger" onClick={handleLogout}>
            <i className="bi bi-box-arrow-right me-2" />Se déconnecter
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-light btn-sm d-lg-none"
              aria-label="Ouvrir le menu"
              onClick={() => setOpen((o) => !o)}
            >
              <i className="bi bi-list fs-5" />
            </button>
            <span className="small text-muted d-none d-sm-inline">
              Plateforme de gestion des formations
            </span>
          </div>
          <div className="d-flex align-items-center gap-2">
            {USE_MOCK && (
              <span className="badge text-bg-warning">Mode démo</span>
            )}
            <NotificationsBell />
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
