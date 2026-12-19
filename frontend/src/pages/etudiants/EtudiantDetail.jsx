import { Link, useParams } from 'react-router-dom';
import { etudiantService } from '../../api/services';
import { useApi } from '../../hooks/useApi';
import { EmptyState, ErrorAlert, Loader, NoteBadge, PageHeader, StatCard, StatusBadge } from '../../components/ui';
import { formatDate, formatNote } from '../../utils/format';

export default function EtudiantDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useApi(
    () => Promise.all([etudiantService.get(id), etudiantService.inscriptions(id)]),
    [id],
  );

  if (loading) return <Loader />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;
  const [e, { inscriptions, moyenne }] = data;

  return (
    <>
      <PageHeader title={`${e.prenom} ${e.nom}`} subtitle={e.email} icon="person-badge">
        <Link to="/etudiants" className="btn btn-light"><i className="bi bi-arrow-left me-1" />Retour</Link>
        <Link to={`/etudiants/${e._id}/modifier`} className="btn btn-primary"><i className="bi bi-pencil me-1" />Modifier</Link>
      </PageHeader>

      <div className="row g-3 mb-3">
        <div className="col-6 col-lg-3"><StatCard icon="mortarboard" label="Niveau" value={e.niveau} /></div>
        <div className="col-6 col-lg-3"><StatCard icon="toggle-on" label="Statut" value={<StatusBadge value={e.statut} />} color="success" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="calendar" label="Créé le" value={formatDate(e.dateCreation)} color="warning" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="award" label="Moyenne générale" value={formatNote(moyenne)} color="info" /></div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <h2 className="h6 fw-semibold mb-3">Inscriptions ({inscriptions.length})</h2>
          {inscriptions.length === 0 ? <EmptyState text="Aucune inscription." /> : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead><tr><th>Formation</th><th>Catégorie</th><th>Inscrit le</th><th>Statut</th><th>Note</th></tr></thead>
                <tbody>
                  {inscriptions.map((i) => (
                    <tr key={i._id}>
                      <td><Link to={`/formations/${i.formationId}`}>{i.formation?.titre}</Link></td>
                      <td className="text-muted">{i.formation?.categorie}</td>
                      <td>{formatDate(i.dateInscription)}</td>
                      <td><StatusBadge value={i.statut} /></td>
                      <td><NoteBadge note={i.note} /></td>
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
