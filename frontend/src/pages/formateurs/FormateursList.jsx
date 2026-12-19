import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formateurService } from '../../api/services';
import { useApi, useDebounce } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { ConfirmModal, EmptyState, ErrorAlert, Loader, PageHeader, Pagination, StatusBadge } from '../../components/ui';
import { SPECIALITES } from '../../utils/constants';

export default function FormateursList() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [specialite, setSpecialite] = useState('');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounce(search);

  const { data, loading, error, reload } = useApi(
    () => formateurService.list({ search: q, specialite, page, limit: 15 }),
    [q, specialite, page],
  );

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await formateurService.remove(toDelete._id);
      toast.success('Formateur supprimé.');
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(err.message);
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader title="Formateurs" subtitle="Équipe pédagogique" icon="person-video3">
        <Link to="/formateurs/nouveau" className="btn btn-primary"><i className="bi bi-plus-lg me-1" />Ajouter un formateur</Link>
      </PageHeader>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="row g-2 mb-3">
            <div className="col-md-8">
              <div className="input-group">
                <span className="input-group-text bg-white"><i className="bi bi-search" /></span>
                <input className="form-control" placeholder="Rechercher par nom, email ou spécialité…" value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
              </div>
            </div>
            <div className="col-md-4">
              <select className="form-select" value={specialite} onChange={(e) => { setSpecialite(e.target.value); setPage(1); }} aria-label="Filtrer par spécialité">
                <option value="">Toutes les spécialités</option>
                {SPECIALITES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <ErrorAlert error={error} onRetry={reload} />
          {loading && !data ? <Loader /> : data && (
            data.data.length === 0 ? <EmptyState icon="person-x" text="Aucun formateur trouvé." /> : (
              <div className={`table-responsive ${loading ? 'opacity-50' : ''}`}>
                <table className="table table-hover align-middle mb-0">
                  <thead><tr><th>Nom</th><th>Email</th><th>Spécialité</th><th>Formations</th><th>Statut</th><th className="text-end">Actions</th></tr></thead>
                  <tbody>
                    {data.data.map((f) => (
                      <tr key={f._id}>
                        <td className="fw-medium"><Link to={`/formateurs/${f._id}`} className="text-reset">{f.nom} {f.prenom}</Link></td>
                        <td className="text-muted">{f.email}</td>
                        <td>{f.specialite}</td>
                        <td><span className="badge text-bg-light border">{f.nbFormations ?? '—'}</span></td>
                        <td><StatusBadge value={f.statut} /></td>
                        <td className="text-end text-nowrap">
                          <Link to={`/formateurs/${f._id}`} className="btn btn-sm btn-light" title="Consulter"><i className="bi bi-eye" /></Link>{' '}
                          <Link to={`/formateurs/${f._id}/modifier`} className="btn btn-sm btn-light" title="Modifier"><i className="bi bi-pencil" /></Link>{' '}
                          <button className="btn btn-sm btn-light text-danger" title="Supprimer" onClick={() => setToDelete(f)}><i className="bi bi-trash" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
          {data && <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />}
        </div>
      </div>

      <ConfirmModal
        show={!!toDelete}
        title="Supprimer le formateur"
        message={toDelete && <>Supprimer <strong>{toDelete.prenom} {toDelete.nom}</strong> ? Un formateur responsable de formations ne peut pas être supprimé.</>}
        confirmLabel="Supprimer"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
