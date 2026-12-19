import { Link } from 'react-router-dom';
import { meService } from '../../api/services';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { ErrorAlert, Loader, PageHeader, StatCard, StatusBadge } from '../../components/ui';
import { formatDate, formatNote, todayIso } from '../../utils/format';

export default function EtudiantDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi(
    () => Promise.all([meService.inscriptions(), meService.notes()]),
    [],
  );

  if (loading) return <Loader />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;

  const [inscriptions, { notes, moyenne }] = data;
  const actives = inscriptions.filter((i) => i.statut === 'active');
  const t = todayIso();
  const aVenir = actives
    .filter((i) => i.formation && i.formation.dateDebut > t)
    .sort((a, b) => a.formation.dateDebut.localeCompare(b.formation.dateDebut));

  return (
    <>
      <PageHeader title={`Bonjour ${user.prenom || user.nom}`} subtitle="Votre espace étudiant" icon="mortarboard">
        <Link to="/formations" className="btn btn-primary"><i className="bi bi-search me-1" />Trouver une formation</Link>
      </PageHeader>

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3"><StatCard icon="card-checklist" label="Inscriptions actives" value={actives.length} /></div>
        <div className="col-6 col-lg-3"><StatCard icon="calendar-event" label="Formations à venir" value={aVenir.length} color="warning" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="journal-check" label="Notes reçues" value={notes.length} color="success" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="award" label="Moyenne générale" value={formatNote(moyenne)} color="info" /></div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h6 fw-semibold mb-0">Prochaines formations</h2>
            <Link to="/mes-inscriptions" className="small">Voir toutes mes inscriptions →</Link>
          </div>
          {aVenir.length === 0 ? (
            <p className="text-muted mb-0">Aucune formation à venir. <Link to="/formations">Parcourez le catalogue</Link>.</p>
          ) : (
            <ul className="list-group list-group-flush">
              {aVenir.slice(0, 5).map((i) => (
                <li key={i._id} className="list-group-item d-flex justify-content-between align-items-center px-0">
                  <div>
                    <Link to={`/formations/${i.formation._id}`} className="fw-medium">{i.formation.titre}</Link>
                    <div className="small text-muted">{i.formation.categorie} · début le {formatDate(i.formation.dateDebut)}</div>
                  </div>
                  <StatusBadge value={i.statut} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
