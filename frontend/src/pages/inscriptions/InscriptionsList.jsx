import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formationService, inscriptionService } from '../../api/services';
import { useApi, useDebounce } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { ConfirmModal, EmptyState, ErrorAlert, Loader, NoteBadge, PageHeader, Pagination, StatusBadge } from '../../components/ui';
import { formatDate, fullName } from '../../utils/format';
import { exportToCsv, exportToPdf } from '../../utils/export';

export default function InscriptionsList() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [formation, setFormation] = useState('');
  const [statut, setStatut] = useState('');
  const [page, setPage] = useState(1);
  const [formations, setFormations] = useState([]);
  const [toCancel, setToCancel] = useState(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounce(search);

  useEffect(() => {
    formationService.list({ limit: 200, sort: 'titre' }).then((r) => setFormations(r.data)).catch(() => {});
  }, []);

  const { data, loading, error, reload } = useApi(
    () => inscriptionService.list({ search: q, formation, statut, page, limit: 15 }),
    [q, formation, statut, page],
  );

  const cancel = async () => {
    setBusy(true);
    try {
      await inscriptionService.annuler(toCancel._id);
      toast.success('Inscription annulée.');
      setToCancel(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await inscriptionService.list({ search: q, formation, statut, page: 1, limit: 1000 });
      exportToCsv('inscriptions', [
        { label: 'Étudiant', value: (r) => fullName(r.etudiant) },
        { label: 'Email', value: (r) => r.etudiant?.email || '' },
        { label: 'Formation', value: (r) => r.formation?.titre || '' },
        { label: 'Date inscription', value: (r) => formatDate(r.dateInscription) },
        { label: 'Statut', value: (r) => r.statut },
        { label: 'Note', value: (r) => (r.note ?? '') },
      ], res.data);
      toast.success('Export CSV généré.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <>
      <PageHeader title="Inscriptions" subtitle="Suivi des inscriptions aux formations" icon="card-checklist">
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleExportCsv}>
          <i className="bi bi-file-earmark-spreadsheet me-1" />CSV
        </button>
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={exportToPdf}>
          <i className="bi bi-printer me-1" />PDF
        </button>
        <Link to="/inscriptions/nouvelle" className="btn btn-primary btn-sm"><i className="bi bi-plus-lg me-1" />Inscrire</Link>
      </PageHeader>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="row g-2 mb-3">
            <div className="col-md-5">
              <div className="input-group">
                <span className="input-group-text bg-white"><i className="bi bi-search" /></span>
                <input className="form-control" placeholder="Rechercher un étudiant (nom, email)…" value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
              </div>
            </div>
            <div className="col-md-4">
              <select className="form-select" value={formation} onChange={(e) => { setFormation(e.target.value); setPage(1); }} aria-label="Filtrer par formation">
                <option value="">Toutes les formations</option>
                {formations.map((f) => <option key={f._id} value={f._id}>{f.titre}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <select className="form-select" value={statut} onChange={(e) => { setStatut(e.target.value); setPage(1); }} aria-label="Filtrer par statut">
                <option value="">Tous les statuts</option>
                <option value="active">Actives</option>
                <option value="terminee">Terminées (notées)</option>
                <option value="annulee">Annulées</option>
              </select>
            </div>
          </div>

          <ErrorAlert error={error} onRetry={reload} />
          {loading && !data ? <Loader /> : data && (
            data.data.length === 0 ? <EmptyState text="Aucune inscription trouvée." /> : (
              <div className={`table-responsive ${loading ? 'opacity-50' : ''}`}>
                <table className="table table-hover align-middle mb-0">
                  <thead><tr><th>Étudiant</th><th>Formation</th><th>Inscrit le</th><th>Statut</th><th>Note</th><th className="text-end">Actions</th></tr></thead>
                  <tbody>
                    {data.data.map((i) => (
                      <tr key={i._id}>
                        <td>
                          <Link to={`/etudiants/${i.etudiantId}`} className="fw-medium">{fullName(i.etudiant)}</Link>
                          <div className="small text-muted">{i.etudiant?.email}</div>
                        </td>
                        <td><Link to={`/formations/${i.formationId}`} className="text-reset">{i.formation?.titre}</Link></td>
                        <td>{formatDate(i.dateInscription)}</td>
                        <td><StatusBadge value={i.statut} /></td>
                        <td><NoteBadge note={i.note} /></td>
                        <td className="text-end">
                          {i.statut === 'active' && (
                            <button className="btn btn-sm btn-light text-danger" onClick={() => setToCancel(i)} title="Annuler">
                              <i className="bi bi-x-circle me-1" />Annuler
                            </button>
                          )}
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
        show={!!toCancel}
        title="Annuler l’inscription"
        message={toCancel && <>Annuler l’inscription de <strong>{fullName(toCancel.etudiant)}</strong> à <strong>{toCancel.formation?.titre}</strong> ?</>}
        confirmLabel="Annuler l’inscription"
        loading={busy}
        onConfirm={cancel}
        onCancel={() => setToCancel(null)}
      />
    </>
  );
}
