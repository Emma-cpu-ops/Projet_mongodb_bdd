import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formationService, inscriptionService, meService } from '../api/services';
import { formatDate, formatNote, fullName } from '../utils/format';

export default function NotificationsBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [readIds, setReadIds] = useState(() => new Set());
  const ref = useRef(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const list = [];
        if (user.role === 'admin') {
          const [formRes, inscRes] = await Promise.all([
            formationService.list({ limit: 100 }),
            inscriptionService.list({ limit: 5 }),
          ]);
          for (const f of formRes.data) {
            if (f.statut === 'ouverte' && f.capaciteMax > 0) {
              const ratio = (f.nbInscrits || 0) / f.capaciteMax;
              if (ratio >= 1) {
                list.push({
                  id: `full-${f._id}`,
                  icon: 'exclamation-triangle',
                  tone: 'danger',
                  title: 'Formation complète',
                  text: `${f.titre} (${f.nbInscrits}/${f.capaciteMax} places)`,
                  to: `/formations/${f._id}`,
                });
              } else if (ratio >= 0.8) {
                list.push({
                  id: `almost-${f._id}`,
                  icon: 'clock-history',
                  tone: 'warning',
                  title: 'Bientôt complète',
                  text: `${f.titre} (${f.nbInscrits}/${f.capaciteMax})`,
                  to: `/formations/${f._id}`,
                });
              }
            }
          }
          for (const i of inscRes.data.slice(0, 3)) {
            list.push({
              id: `insc-${i._id}`,
              icon: 'person-check',
              tone: 'primary',
              title: 'Inscription récente',
              text: `${fullName(i.etudiant)} — ${i.formation?.titre || ''}`,
              to: '/inscriptions',
            });
          }
        } else if (user.role === 'formateur') {
          const formRes = await formationService.list({ formateur: user.formateurId, limit: 20 });
          for (const f of formRes.data.slice(0, 5)) {
            list.push({
              id: `f-${f._id}`,
              icon: 'easel',
              tone: 'primary',
              title: f.titre,
              text: `${f.nbInscrits || 0}/${f.capaciteMax} inscrits · Début ${formatDate(f.dateDebut)}`,
              to: `/formations/${f._id}`,
            });
          }
        } else if (user.role === 'etudiant') {
          const { notes } = await meService.notes();
          for (const n of notes.slice(0, 4)) {
            list.push({
              id: `note-${n._id}`,
              icon: 'award',
              tone: n.note >= 10 ? 'success' : 'danger',
              title: `Note publiée : ${formatNote(n.note)}`,
              text: n.formation?.titre || '',
              to: '/mes-notes',
            });
          }
        }
        if (active) setItems(list);
      } catch {
        // Silencieux si l'API est temporairement indisponible
      }
    }
    load();
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const unreadCount = items.filter((it) => !readIds.has(it.id)).length;
  const markAllRead = () => setReadIds(new Set(items.map((it) => it.id)));

  return (
    <div className="position-relative" ref={ref}>
      <button
        type="button"
        className="btn btn-light btn-sm position-relative"
        aria-label="Notifications"
        onClick={() => setOpen((o) => !o)}
      >
        <i className="bi bi-bell" />
        {unreadCount > 0 && (
          <span
            className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
            style={{ fontSize: '0.65rem', padding: '0.25em 0.45em' }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="notif-dropdown bg-white position-absolute end-0 mt-2 z-3">
          <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
            <span className="fw-semibold small">Notifications</span>
            {unreadCount > 0 && (
              <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={markAllRead}>
                Tout marquer lu
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <div className="p-3 text-center text-muted small">Aucune notification pour le moment.</div>
          ) : (
            <div className="list-group list-group-flush">
              {items.map((it) => {
                const unread = !readIds.has(it.id);
                return (
                  <Link
                    key={it.id}
                    to={it.to}
                    className={`list-group-item list-group-item-action px-3 py-2 ${unread ? 'bg-light' : ''}`}
                    onClick={() => {
                      setReadIds((prev) => new Set(prev).add(it.id));
                      setOpen(false);
                    }}
                  >
                    <div className="d-flex gap-2 align-items-start">
                      <i className={`bi bi-${it.icon} text-${it.tone} mt-1`} />
                      <div className="min-w-0">
                        <div className="small fw-semibold text-dark">{it.title}</div>
                        <div className="small text-muted text-truncate">{it.text}</div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
