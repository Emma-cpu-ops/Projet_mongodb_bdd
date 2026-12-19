import { Link } from 'react-router-dom';
import { Bar } from 'react-chartjs-2';
import { meService } from '../../api/services';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { EmptyState, ErrorAlert, Loader, NoteBadge, PageHeader, StatCard, StatusBadge } from '../../components/ui';
import { PALETTE, barOptions } from '../../components/charts';
import { formatDate, formatNote } from '../../utils/format';

export default function FormateurDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi(() => meService.formations(), []);

  if (loading) return <Loader />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;

  const formations = data || [];
  const totalInscrits = formations.reduce((s, f) => s + f.nbInscrits, 0);
  const moyennes = formations.filter((f) => f.moyenne != null);
  const moyenneGlobale = moyennes.length ? moyennes.reduce((s, f) => s + f.moyenne, 0) / moyennes.length : null;
  const enCours = formations.filter((f) => f.statut === 'ouverte' || f.statut === 'en_cours').length;

  return (
    <>
      <PageHeader title={`Bonjour ${user.prenom || user.nom}`} subtitle="Suivi de vos formations et de vos étudiants" icon="easel" />

      <div className="row g-3 mb-3">
        <div className="col-6 col-lg-3"><StatCard icon="journal-bookmark" label="Mes formations" value={formations.length} /></div>
        <div className="col-6 col-lg-3"><StatCard icon="door-open" label="Ouvertes ou en cours" value={enCours} color="success" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="people" label="Étudiants inscrits" value={totalInscrits} color="warning" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="award" label="Moyenne de mes formations" value={formatNote(moyenneGlobale)} color="info" /></div>
      </div>

      {formations.length === 0 ? (
        <EmptyState icon="journal-x" text="Aucune formation ne vous est attribuée pour le moment." />
      ) : (
        <div className="row g-3">
          <div className="col-lg-6">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <h2 className="h6 fw-semibold mb-3">Moyenne par formation</h2>
                <div className="chart-box">
                  <Bar
                    data={{
                      labels: formations.map((f) => f.titre),
                      datasets: [{ label: 'Moyenne /20', data: formations.map((f) => f.moyenne ?? 0), backgroundColor: PALETTE[0], borderRadius: 6 }],
                    }}
                    options={{ ...barOptions(), scales: { ...barOptions().scales, y: { beginAtZero: true, max: 20 } } }}
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <h2 className="h6 fw-semibold mb-3">Mes formations</h2>
                <ul className="list-group list-group-flush">
                  {formations.map((f) => (
                    <li key={f._id} className="list-group-item d-flex justify-content-between align-items-center px-0">
                      <div>
                        <Link to={`/formations/${f._id}`} className="fw-medium">{f.titre}</Link>
                        <div className="small text-muted">{formatDate(f.dateDebut)} → {formatDate(f.dateFin)} · {f.nbInscrits}/{f.capaciteMax} inscrits</div>
                      </div>
                      <div className="text-end">
                        <StatusBadge value={f.statut} />
                        <div className="mt-1"><NoteBadge note={f.moyenne} /></div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
