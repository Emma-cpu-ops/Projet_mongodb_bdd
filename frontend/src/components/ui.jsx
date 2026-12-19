// Petits composants réutilisables de l'interface
import { BADGES, CATEGORIES, label } from '../utils/constants';
import { noteColor, formatNote } from '../utils/format';

export function Loader({ text = 'Chargement…' }) {
  return (
    <div className="d-flex align-items-center justify-content-center py-5 text-muted">
      <div className="spinner-border spinner-border-sm me-2" role="status" />
      {text}
    </div>
  );
}

export function ErrorAlert({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="alert alert-danger d-flex align-items-center justify-content-between" role="alert">
      <span><i className="bi bi-exclamation-triangle-fill me-2" />{error.message || String(error)}</span>
      {onRetry && <button className="btn btn-sm btn-outline-danger" onClick={onRetry}>Réessayer</button>}
    </div>
  );
}

export function EmptyState({ icon = 'inbox', text = 'Aucun résultat.' }) {
  return (
    <div className="text-center text-muted py-5">
      <i className={`bi bi-${icon} fs-1 d-block mb-2`} />
      {text}
    </div>
  );
}

export function StatusBadge({ value }) {
  return <span className={`badge rounded-pill text-bg-${BADGES[value] || 'light'}`}>{label(value)}</span>;
}

export function NoteBadge({ note }) {
  return <span className={`badge text-bg-${noteColor(note)}`}>{formatNote(note)}</span>;
}

export function PageHeader({ title, subtitle, icon, children }) {
  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
      <div>
        <h1 className="h3 mb-1">{icon && <i className={`bi bi-${icon} me-2 text-primary`} />}{title}</h1>
        {subtitle && <p className="text-muted mb-0">{subtitle}</p>}
      </div>
      <div className="d-flex gap-2">{children}</div>
    </div>
  );
}

export function StatCard({ icon, label, value, color = 'primary', hint }) {
  return (
    <div className="card stat-card h-100 border-0 shadow-sm">
      <div className="card-body d-flex align-items-center">
        <div className={`stat-icon bg-${color}-subtle text-${color} me-3`}>
          <i className={`bi bi-${icon}`} />
        </div>
        <div>
          <div className="text-muted small">{label}</div>
          <div className="fs-4 fw-semibold">{value ?? '—'}</div>
          {hint && <div className="small text-muted">{hint}</div>}
        </div>
      </div>
    </div>
  );
}

export function Pagination({ page, pages, total, onChange }) {
  if (!pages || pages <= 1) return total != null ? <div className="small text-muted mt-2">{total} résultat(s)</div> : null;
  const items = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, page + 2);
  for (let p = start; p <= end; p += 1) items.push(p);
  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between mt-3 gap-2">
      <span className="small text-muted">{total} résultat(s) — page {page}/{pages}</span>
      <nav aria-label="Pagination">
        <ul className="pagination pagination-sm mb-0">
          <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
            <button className="page-link" onClick={() => onChange(page - 1)} aria-label="Précédent">‹</button>
          </li>
          {start > 1 && <li className="page-item disabled"><span className="page-link">…</span></li>}
          {items.map((p) => (
            <li key={p} className={`page-item ${p === page ? 'active' : ''}`}>
              <button className="page-link" onClick={() => onChange(p)}>{p}</button>
            </li>
          ))}
          {end < pages && <li className="page-item disabled"><span className="page-link">…</span></li>}
          <li className={`page-item ${page >= pages ? 'disabled' : ''}`}>
            <button className="page-link" onClick={() => onChange(page + 1)} aria-label="Suivant">›</button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

// Fenêtre de confirmation (suppression, annulation…) sans dépendre du JS de Bootstrap
export function ConfirmModal({ show, title, message, confirmLabel = 'Confirmer', variant = 'danger', loading, onConfirm, onCancel }) {
  if (!show) return null;
  return (
    <>
      <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true" onClick={onCancel}>
        <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{title}</h5>
              <button type="button" className="btn-close" aria-label="Fermer" onClick={onCancel} />
            </div>
            <div className="modal-body">{message}</div>
            <div className="modal-footer">
              <button className="btn btn-light" onClick={onCancel} disabled={loading}>Annuler</button>
              <button className={`btn btn-${variant}`} onClick={onConfirm} disabled={loading}>
                {loading && <span className="spinner-border spinner-border-sm me-2" />}
                {confirmLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </>
  );
}

// Champ de formulaire Bootstrap avec message d'erreur
export function Field({ label, error, children, className = 'col-md-6', hint }) {
  return (
    <div className={className}>
      <label className="form-label fw-medium">{label}</label>
      {children}
      {error ? <div className="invalid-feedback d-block">{error}</div> : hint && <div className="form-text">{hint}</div>}
    </div>
  );
}

// Badge de catégorie : chaque catégorie de formation a sa propre couleur
const CAT_COLORS = [
  ['#ede9fe', '#6d28d9'], ['#fce7f3', '#be185d'], ['#fef3c7', '#b45309'], ['#cffafe', '#0e7490'],
  ['#d1fae5', '#047857'], ['#f3e8ff', '#7e22ce'], ['#ffe4e6', '#be123c'], ['#e0e7ff', '#4338ca'],
];
export function categoryColors(categorie) {
  const i = CATEGORIES.indexOf(categorie);
  return CAT_COLORS[(i < 0 ? 0 : i) % CAT_COLORS.length];
}
export function CategoryBadge({ value }) {
  const [bg, fg] = categoryColors(value);
  return <span className="badge rounded-pill" style={{ backgroundColor: bg, color: fg }}>{value}</span>;
}
