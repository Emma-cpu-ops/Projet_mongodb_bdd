import { Link } from 'react-router-dom';
import { meService } from '../../api/services';
import { useApi } from '../../hooks/useApi';
import { EmptyState, ErrorAlert, Loader, NoteBadge, PageHeader, StatusBadge, CategoryBadge, categoryColors } from '../../components/ui';
import { formatDate } from '../../utils/format';

export default function MesFormations() {
  const { data, loading, error, reload } = useApi(() => meService.formations(), []);

  if (loading) return <Loader />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;

  return (
    <>
      <PageHeader title="Mes formations" subtitle="Ouvrez une formation pour voir les inscrits et saisir les notes." icon="easel" />
      {data.length === 0 ? <EmptyState icon="journal-x" text="Aucune formation ne vous est attribuée." /> : (
        <div className="row g-3">
          {data.map((f) => (
            <div key={f._id} className="col-md-6 col-xl-4">
              <div className="card formation-card border-0 shadow-sm h-100" style={{ "--cat-color": categoryColors(f.categorie)[1] }}>
                <div className="card-body">
                  <div className="d-flex justify-content-between mb-2">
                    <CategoryBadge value={f.categorie} />
                    <StatusBadge value={f.statut} />
                  </div>
                  <h2 className="h6 fw-semibold">{f.titre}</h2>
                  <div className="small text-muted mb-3">{formatDate(f.dateDebut)} → {formatDate(f.dateFin)}</div>
                  <div className="d-flex justify-content-between small">
                    <span><i className="bi bi-people me-1" />{f.nbInscrits}/{f.capaciteMax} inscrits</span>
                    <span>Moyenne : <NoteBadge note={f.moyenne} /></span>
                  </div>
                </div>
                <div className="card-footer bg-white border-0 pt-0 pb-3">
                  <Link to={`/formations/${f._id}`} className="btn btn-sm btn-primary w-100">
                    <i className="bi bi-pencil-square me-1" />Étudiants et notes
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
