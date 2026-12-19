import { Link, useParams } from 'react-router-dom';
import { formateurService } from '../../api/services';
import { useApi } from '../../hooks/useApi';
import { EmptyState, ErrorAlert, Loader, NoteBadge, PageHeader, StatCard, StatusBadge } from '../../components/ui';
import { formatDate, formatPrix } from '../../utils/format';

export default function FormateurDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useApi(
    () => Promise.all([formateurService.get(id), formateurService.formations(id)]),
    [id],
  );

  if (loading) return <Loader />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;
  const [f, formations] = data;
  const inscrits = formations.reduce((s, x) => s + x.nbInscrits, 0);

  return (
    <>
      <PageHeader title={`${f.prenom} ${f.nom}`} subtitle={f.email} icon="person-video3">
        <Link to="/formateurs" className="btn btn-light"><i className="bi bi-arrow-left me-1" />Retour</Link>
        <Link to={`/formateurs/${f._id}/modifier`} className="btn btn-primary"><i className="bi bi-pencil me-1" />Modifier</Link>
      </PageHeader>

      <div className="row g-3 mb-3">
        <div className="col-6 col-lg-3"><StatCard icon="tag" label="Spécialité" value={<span className="fs-6">{f.specialite}</span>} /></div>
        <div className="col-6 col-lg-3"><StatCard icon="toggle-on" label="Statut" value={<StatusBadge value={f.statut} />} color="success" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="journal-bookmark" label="Formations" value={formations.length} color="warning" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="people" label="Étudiants inscrits" value={inscrits} color="info" /></div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <h2 className="h6 fw-semibold mb-3">Formations dont il est responsable</h2>
          {formations.length === 0 ? <EmptyState text="Aucune formation." /> : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead><tr><th>Titre</th><th>Dates</th><th>Prix</th><th>Inscrits</th><th>Moyenne</th><th>Statut</th></tr></thead>
                <tbody>
                  {formations.map((x) => (
                    <tr key={x._id}>
                      <td><Link to={`/formations/${x._id}`}>{x.titre}</Link></td>
                      <td className="small">{formatDate(x.dateDebut)} → {formatDate(x.dateFin)}</td>
                      <td>{formatPrix(x.prix)}</td>
                      <td>{x.nbInscrits}/{x.capaciteMax}</td>
                      <td><NoteBadge note={x.moyenne} /></td>
                      <td><StatusBadge value={x.statut} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
