import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formationService, inscriptionService, meService } from '../../api/services';
import { useApi } from '../../hooks/useApi';
import { USE_MOCK } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ConfirmModal, EmptyState, ErrorAlert, Loader, NoteBadge, PageHeader, StatusBadge } from '../../components/ui';
import { formatDate, formatNote, formatPrix, fullName } from '../../utils/format';
import { validateNote } from '../../utils/validation';

// Cellule d'édition de note (formateur responsable ou administrateur)
function NoteCell({ inscription, onSaved }) {
  const toast = useToast();
  const [value, setValue] = useState(inscription.note ?? '');
  const [saving, setSaving] = useState(false);
  const error = validateNote(value);
  const changed = String(value) !== String(inscription.note ?? '');

  const save = async () => {
    if (error) return;
    setSaving(true);
    try {
      await inscriptionService.noter(inscription._id, value === '' ? null : Number(value));
      toast.success(`Note de ${fullName(inscription.etudiant)} enregistrée.`);
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (inscription.statut === 'annulee') return <span className="text-muted">—</span>;
  return (
    <div className="d-flex align-items-center gap-1">
      <input type="number" min="0" max="20" step="0.25" className={`form-control form-control-sm note-input ${error ? 'is-invalid' : ''}`}
        value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && changed && save()}
        aria-label={`Note de ${fullName(inscription.etudiant)}`} title={error || ''} />
      <button className="btn btn-sm btn-primary" disabled={!changed || !!error || saving} onClick={save} title="Enregistrer la note">
        {saving ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-check-lg" />}
      </button>
    </div>
  );
}

export default function FormationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(null); // { type, payload }
  const [busy, setBusy] = useState(false);

  const { data: f, loading, error, reload } = useApi(() => formationService.get(id), [id]);
  const canManage = f && (user.role === 'admin' || (user.role === 'formateur' && f.formateurId === user.formateurId));
  const isEtudiant = user.role === 'etudiant';

  const inscrits = useApi(
    () => (canManage ? formationService.etudiants(id) : Promise.resolve(null)),
    [id, canManage],
  );
  const mesInscriptions = useApi(
    () => (isEtudiant ? meService.inscriptions() : Promise.resolve(null)),
    [isEtudiant],
  );

  if (loading) return <Loader />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;

  const dejaInscrit = mesInscriptions.data?.some((i) => i.formationId === f._id && i.statut !== 'annulee');
  const refreshAll = () => { reload(); inscrits.reload(); mesInscriptions.reload(); };

  const runConfirm = async () => {
    setBusy(true);
    try {
      if (confirm.type === 'inscrire') {
        await inscriptionService.create({ formationId: f._id });
        toast.success('Inscription confirmée !');
      } else if (confirm.type === 'annuler') {
        await inscriptionService.annuler(confirm.payload._id);
        toast.success('Inscription annulée.');
      } else if (confirm.type === 'supprimer' || confirm.type === 'forcer') {
        await formationService.remove(f._id, confirm.type === 'forcer');
        toast.success('Formation supprimée.');
        navigate('/formations');
        return;
      }
      setConfirm(null);
      refreshAll();
    } catch (err) {
      // Suppression contrôlée : la formation a des inscriptions → on propose la suppression forcée
      if (confirm.type === 'supprimer' && err.status === 409 && USE_MOCK) {
        setConfirm({ type: 'forcer', message: err.message });
      } else {
        toast.error(err.message);
        setConfirm(null);
      }
    } finally {
      setBusy(false);
    }
  };

  const valides = inscrits.data?.filter((i) => i.statut !== 'annulee') || [];
  const notes = valides.filter((i) => i.note != null).map((i) => i.note);
  const moyenne = notes.length ? notes.reduce((a, b) => a + b, 0) / notes.length : null;

  const MODALS = {
    inscrire: { title: 'Confirmer l’inscription', message: <>Vous inscrire à <strong>{f.titre}</strong> ({formatPrix(f.prix)}) ?</>, label: 'Je m’inscris', variant: 'primary' },
    annuler: { title: 'Annuler l’inscription', message: <>Annuler l’inscription de <strong>{fullName(confirm?.payload?.etudiant)}</strong> ?</>, label: 'Annuler l’inscription', variant: 'danger' },
    supprimer: { title: 'Supprimer la formation', message: <>Supprimer définitivement <strong>{f.titre}</strong> ?</>, label: 'Supprimer', variant: 'danger' },
    forcer: { title: 'Suppression contrôlée', message: <><div className="alert alert-warning mb-2">{confirm?.message}</div>Toutes les inscriptions de cette formation seront supprimées. Continuer ?</>, label: 'Supprimer quand même', variant: 'danger' },
  };
  const modal = confirm && MODALS[confirm.type];

  return (
    <>
      <PageHeader title={f.titre} subtitle={f.categorie} icon="journal-bookmark">
        <Link to={user.role === 'formateur' ? '/mes-formations' : '/formations'} className="btn btn-light"><i className="bi bi-arrow-left me-1" />Retour</Link>
        {user.role === 'admin' && (
          <>
            <Link to={`/formations/${f._id}/modifier`} className="btn btn-outline-primary"><i className="bi bi-pencil me-1" />Modifier</Link>
            <button className="btn btn-outline-danger" onClick={() => setConfirm({ type: 'supprimer' })}><i className="bi bi-trash me-1" />Supprimer</button>
          </>
        )}
      </PageHeader>

      <div className="row g-3 mb-3">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <div className="mb-3"><StatusBadge value={f.statut} /></div>
              <p>{f.description}</p>
              <div className="row g-3 small">
                <div className="col-sm-6"><i className="bi bi-person me-2 text-muted" />Formateur : <strong>{fullName(f.formateur)}</strong></div>
                <div className="col-sm-6"><i className="bi bi-clock me-2 text-muted" />Durée : <strong>{f.dureeHeures} heures</strong></div>
                <div className="col-sm-6"><i className="bi bi-calendar3 me-2 text-muted" />Début : <strong>{formatDate(f.dateDebut)}</strong></div>
                <div className="col-sm-6"><i className="bi bi-calendar-check me-2 text-muted" />Fin : <strong>{formatDate(f.dateFin)}</strong></div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body d-flex flex-column">
              <div className="display-6 fw-bold mb-1">{formatPrix(f.prix)}</div>
              <div className="text-muted mb-3">{f.nbInscrits}/{f.capaciteMax} inscrits · {f.placesRestantes} place(s) restante(s)</div>
              <div className="progress mb-3" style={{ height: 8 }}>
                <div className={`progress-bar ${f.placesRestantes === 0 ? 'bg-danger' : ''}`} style={{ width: `${(f.nbInscrits / f.capaciteMax) * 100}%` }} />
              </div>
              {isEtudiant && (
                <div className="mt-auto">
                  {dejaInscrit ? (
                    <div className="alert alert-success mb-0 py-2"><i className="bi bi-check-circle me-2" />Vous êtes inscrit(e) à cette formation.</div>
                  ) : f.statut !== 'ouverte' ? (
                    <div className="alert alert-secondary mb-0 py-2">Les inscriptions sont fermées.</div>
                  ) : f.placesRestantes === 0 ? (
                    <div className="alert alert-danger mb-0 py-2">Formation complète.</div>
                  ) : (
                    <button className="btn btn-primary w-100" disabled={mesInscriptions.loading} onClick={() => setConfirm({ type: 'inscrire' })}>
                      <i className="bi bi-pencil-square me-1" />S’inscrire
                    </button>
                  )}
                </div>
              )}
              {canManage && <div className="mt-auto small text-muted">Moyenne de la formation : <NoteBadge note={moyenne} /></div>}
            </div>
          </div>
        </div>
      </div>

      {canManage && (
        <div className="card border-0 shadow-sm">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h6 fw-semibold mb-0">Étudiants inscrits ({valides.length})</h2>
              <span className="small text-muted">Moyenne : {formatNote(moyenne)}</span>
            </div>
            <ErrorAlert error={inscrits.error} onRetry={inscrits.reload} />
            {inscrits.loading && !inscrits.data ? <Loader /> : inscrits.data?.length === 0 ? <EmptyState text="Aucun étudiant inscrit." /> : inscrits.data && (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead><tr><th>Étudiant</th><th>Niveau</th><th>Inscrit le</th><th>Statut</th><th>Note /20</th>{user.role === 'admin' && <th />}</tr></thead>
                  <tbody>
                    {inscrits.data.map((i) => (
                      <tr key={i._id} className={i.statut === 'annulee' ? 'text-muted' : ''}>
                        <td>
                          {user.role === 'admin'
                            ? <Link to={`/etudiants/${i.etudiantId}`}>{fullName(i.etudiant)}</Link>
                            : fullName(i.etudiant)}
                          <div className="small text-muted">{i.etudiant?.email}</div>
                        </td>
                        <td>{i.etudiant?.niveau}</td>
                        <td>{formatDate(i.dateInscription)}</td>
                        <td><StatusBadge value={i.statut} /></td>
                        <td><NoteCell key={`${i._id}-${i.note}`} inscription={i} onSaved={inscrits.reload} /></td>
                        {user.role === 'admin' && (
                          <td className="text-end">
                            {i.statut === 'active' && (
                              <button className="btn btn-sm btn-light text-danger" title="Annuler l’inscription" onClick={() => setConfirm({ type: 'annuler', payload: i })}>
                                <i className="bi bi-x-circle" />
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        show={!!modal}
        title={modal?.title}
        message={modal?.message}
        confirmLabel={modal?.label}
        variant={modal?.variant}
        loading={busy}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
