import { useState } from 'react';
import { Link } from 'react-router-dom';
import { etudiantService } from '../../api/services';
import { useApi, useDebounce } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { ConfirmModal, EmptyState, ErrorAlert, Loader, PageHeader, Pagination, StatusBadge } from '../../components/ui';
import { NIVEAUX } from '../../utils/constants';
import { formatDate } from '../../utils/format';
import { exportToCsv, exportToPdf } from '../../utils/export';

export default function EtudiantsList() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [niveau, setNiveau] = useState('');
  const [statut, setStatut] = useState('');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounce(search);

  const { data, loading, error, reload } = useApi(
    () => etudiantService.list({ search: q, niveau, statut, page, limit: 15 }),
    [q, niveau, statut, page],
  );

  const resetPage = (setter) => (e) => { setter(e.target.value); setPage(1); };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await etudiantService.remove(toDelete._id);
      toast.success(`${toDelete.prenom} ${toDelete.nom} a été supprimé(e).`);
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await etudiantService.list({ search: q, niveau, statut, page: 1, limit: 500 });
      exportToCsv('etudiants', [
        { label: 'Nom', value: (r) => r.nom },
        { label: 'Prénom', value: (r) => r.prenom },
        { label: 'Email', value: (r) => r.email },
        { label: 'Niveau', value: (r) => r.niveau },
        { label: 'Statut', value: (r) => r.statut },
        { label: 'Date création', value: (r) => formatDate(r.dateCreation) },
      ], res.data);
      toast.success('Export CSV généré.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <>
      <PageHeader title="Étudiants" subtitle="Gestion des étudiants inscrits sur la plateforme" icon="people">
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleExportCsv}>
          <i className="bi bi-file-earmark-spreadsheet me-1" />CSV
        </button>
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={exportToPdf}>
          <i className="bi bi-printer me-1" />PDF
        </button>
        <Link to="/etudiants/nouveau" className="btn btn-primary btn-sm"><i className="bi bi-plus-lg me-1" />Ajouter</Link>
      </PageHeader>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="row g-2 mb-3">
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white"><i className="bi bi-search" /></span>
                <input className="form-control" placeholder="Rechercher par nom, prénom ou email…" value={search} onChange={resetPage(setSearch)} />
              </div>
            </div>
            <div className="col-6 col-md-3">
              <select className="form-select" value={niveau} onChange={resetPage(setNiveau)} aria-label="Filtrer par niveau">
                <option value="">Tous les niveaux</option>
                {NIVEAUX.map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <select className="form-select" value={statut} onChange={resetPage(setStatut)} aria-label="Filtrer par statut">
                <option value="">Tous les statuts</option>
                <option value="actif">Actif</option>
                <option value="inactif">Inactif</option>
                <option value="diplome">Diplômé</option>
              </select>
            </div>
          </div>

          <ErrorAlert error={error} onRetry={reload} />
          {loading && !data ? <Loader /> : data && (
            data.data.length === 0 ? <EmptyState icon="person-x" text="Aucun étudiant ne correspond à votre recherche." /> : (
              <div className={`table-responsive ${loading ? 'opacity-50' : ''}`}>
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr><th>Nom</th><th>Email</th><th>Niveau</th><th>Statut</th><th>Créé le</th><th className="text-end">Actions</th></tr>
                  </thead>
                  <tbody>
                    {data.data.map((e) => (
                      <tr key={e._id}>
                        <td className="fw-medium"><Link to={`/etudiants/${e._id}`} className="text-reset">{e.nom} {e.prenom}</Link></td>
                        <td className="text-muted">{e.email}</td>
                        <td><span className="badge text-bg-light border">{e.niveau}</span></td>
                        <td><StatusBadge value={e.statut} /></td>
                        <td>{formatDate(e.dateCreation)}</td>
                        <td className="text-end text-nowrap">
                          <Link to={`/etudiants/${e._id}`} className="btn btn-sm btn-light" title="Consulter"><i className="bi bi-eye" /></Link>{' '}
                          <Link to={`/etudiants/${e._id}/modifier`} className="btn btn-sm btn-light" title="Modifier"><i className="bi bi-pencil" /></Link>{' '}
                          <button className="btn btn-sm btn-light text-danger" title="Supprimer" onClick={() => setToDelete(e)}><i className="bi bi-trash" /></button>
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
        title="Supprimer l’étudiant"
        message={toDelete && <>Supprimer définitivement <strong>{toDelete.prenom} {toDelete.nom}</strong> ? Ses inscriptions et son compte seront aussi supprimés.</>}
        confirmLabel="Supprimer"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
