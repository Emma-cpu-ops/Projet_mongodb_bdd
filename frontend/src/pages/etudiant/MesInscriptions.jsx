import { useState } from 'react';
import { Link } from 'react-router-dom';
import { inscriptionService, meService } from '../../api/services';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { ConfirmModal, EmptyState, ErrorAlert, Loader, NoteBadge, PageHeader, StatusBadge } from '../../components/ui';
import { formatDate, todayIso } from '../../utils/format';

export default function MesInscriptions() {
  const toast = useToast();
  const [filtre, setFiltre] = useState('active');
  const [toCancel, setToCancel] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useApi(() => meService.inscriptions(), []);

  const cancel = async () => {
    setBusy(true);
    try {
      await inscriptionService.annuler(toCancel._id);
      toast.success('Votre inscription a été annulée.');
      setToCancel(null);
      reload();
    } catch (err) {
      toast.error(err.message);
      setToCancel(null);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loader />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;
  const t = todayIso();
  const list = data.filter((i) => !filtre || i.statut === filtre);

  return (
    <>
      <PageHeader title="Mes inscriptions" subtitle="Vous pouvez annuler une inscription tant que la formation n’a pas commencé." icon="card-checklist">
        <Link to="/formations" className="btn btn-primary"><i className="bi bi-search me-1" />Catalogue</Link>
      </PageHeader>

      <div className="btn-group mb-3" role="group" aria-label="Filtrer">
        {[['active', 'Actives'], ['terminee', 'Terminées'], ['annulee', 'Annulées'], ['', 'Toutes']].map(([v, l]) => (
          <button key={l} className={`btn btn-sm ${filtre === v ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setFiltre(v)}>{l}</button>
        ))}
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          {list.length === 0 ? <EmptyState text="Aucune inscription." /> : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead><tr><th>Formation</th><th>Dates</th><th>Inscrit le</th><th>Statut</th><th>Note</th><th /></tr></thead>
                <tbody>
                  {list.map((i) => {
                    const annulable = i.statut === 'active' && i.formation?.dateDebut > t;
                    return (
                      <tr key={i._id}>
                        <td>
                          <Link to={`/formations/${i.formationId}`} className="fw-medium">{i.formation?.titre}</Link>
                          <div className="small text-muted">{i.formation?.categorie}</div>
                        </td>
                        <td className="small">{formatDate(i.formation?.dateDebut)} → {formatDate(i.formation?.dateFin)}</td>
                        <td>{formatDate(i.dateInscription)}</td>
                        <td><StatusBadge value={i.statut} /></td>
                        <td><NoteBadge note={i.note} /></td>
                        <td className="text-end">
                          {annulable ? (
                            <button className="btn btn-sm btn-outline-danger" onClick={() => setToCancel(i)}>Annuler</button>
                          ) : i.statut === 'active' && <span className="small text-muted">Commencée</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        show={!!toCancel}
        title="Annuler mon inscription"
        message={toCancel && <>Voulez-vous vraiment annuler votre inscription à <strong>{toCancel.formation?.titre}</strong> ?</>}
        confirmLabel="Oui, annuler"
        loading={busy}
        onConfirm={cancel}
        onCancel={() => setToCancel(null)}
      />
    </>
  );
}
