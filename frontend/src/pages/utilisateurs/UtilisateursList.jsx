import { useState } from 'react';
import { utilisateurService } from '../../api/services';
import { useApi, useDebounce } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ConfirmModal, EmptyState, ErrorAlert, Field, Loader, PageHeader, Pagination, StatusBadge } from '../../components/ui';
import { ROLES } from '../../utils/constants';
import { validatePassword, EMAIL_RE } from '../../utils/validation';

const EMPTY = { nom: '', prenom: '', email: '', password: '' };

export default function UtilisateursList() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const q = useDebounce(search);

  const { data, loading, error, reload } = useApi(
    () => utilisateurService.list({ search: q, role, page, limit: 15 }),
    [q, role, page],
  );

  const toggle = async (u) => {
    try {
      await utilisateurService.update(u._id, { actif: !u.actif });
      toast.success(`Compte ${u.actif ? 'désactivé' : 'réactivé'}.`);
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const create = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!values.nom.trim()) errs.nom = 'Obligatoire.';
    if (!values.prenom.trim()) errs.prenom = 'Obligatoire.';
    if (!EMAIL_RE.test(values.email.trim())) errs.email = 'Email invalide.';
    const pe = validatePassword(values.password, true);
    if (pe) errs.password = pe;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await utilisateurService.create({ ...values, email: values.email.trim().toLowerCase(), role: 'admin' });
      toast.success('Compte administrateur créé.');
      setShowForm(false);
      setValues(EMPTY);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await utilisateurService.remove(toDelete._id);
      toast.success('Compte supprimé.');
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(err.message);
      setToDelete(null);
    } finally {
      setSaving(false);
    }
  };

  const on = (name) => (e) => setValues((v) => ({ ...v, [name]: e.target.value }));

  return (
    <>
      <PageHeader title="Comptes utilisateurs" subtitle="Accès à la plateforme et rôles" icon="shield-lock">
        <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
          <i className={`bi bi-${showForm ? 'x-lg' : 'plus-lg'} me-1`} />{showForm ? 'Fermer' : 'Nouvel administrateur'}
        </button>
      </PageHeader>

      {showForm && (
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body">
            <p className="small text-muted">Les comptes étudiants et formateurs sont créés automatiquement depuis leurs pages respectives.</p>
            <form onSubmit={create} noValidate className="row g-3">
              <Field label="Nom" error={errors.nom} className="col-md-3"><input className={`form-control ${errors.nom ? 'is-invalid' : ''}`} value={values.nom} onChange={on('nom')} /></Field>
              <Field label="Prénom" error={errors.prenom} className="col-md-3"><input className={`form-control ${errors.prenom ? 'is-invalid' : ''}`} value={values.prenom} onChange={on('prenom')} /></Field>
              <Field label="Email" error={errors.email} className="col-md-3"><input type="email" className={`form-control ${errors.email ? 'is-invalid' : ''}`} value={values.email} onChange={on('email')} /></Field>
              <Field label="Mot de passe" error={errors.password} className="col-md-3"><input type="password" autoComplete="new-password" className={`form-control ${errors.password ? 'is-invalid' : ''}`} value={values.password} onChange={on('password')} /></Field>
              <div className="col-12 text-end">
                <button className="btn btn-primary" disabled={saving}>{saving && <span className="spinner-border spinner-border-sm me-2" />}Créer le compte</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="row g-2 mb-3">
            <div className="col-md-8">
              <div className="input-group">
                <span className="input-group-text bg-white"><i className="bi bi-search" /></span>
                <input className="form-control" placeholder="Rechercher un compte…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
              </div>
            </div>
            <div className="col-md-4">
              <select className="form-select" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filtrer par rôle">
                <option value="">Tous les rôles</option>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
          <ErrorAlert error={error} onRetry={reload} />
          {loading && !data ? <Loader /> : data && (
            data.data.length === 0 ? <EmptyState text="Aucun compte." /> : (
              <div className={`table-responsive ${loading ? 'opacity-50' : ''}`}>
                <table className="table table-hover align-middle mb-0">
                  <thead><tr><th>Nom</th><th>Email</th><th>Rôle</th><th>État</th><th className="text-end">Actions</th></tr></thead>
                  <tbody>
                    {data.data.map((u) => (
                      <tr key={u._id}>
                        <td className="fw-medium">{u.nom} {u.prenom} {u._id === me._id && <span className="badge text-bg-light border ms-1">vous</span>}</td>
                        <td className="text-muted">{u.email}</td>
                        <td><span className={`badge text-bg-${u.role === 'admin' ? 'dark' : u.role === 'formateur' ? 'primary' : 'info'}`}>{ROLES[u.role]}</span></td>
                        <td><StatusBadge value={u.actif ? 'actif' : 'inactif'} /></td>
                        <td className="text-end text-nowrap">
                          {u._id !== me._id && (
                            <>
                              <button className="btn btn-sm btn-light" onClick={() => toggle(u)} title={u.actif ? 'Désactiver' : 'Activer'}>
                                <i className={`bi bi-toggle-${u.actif ? 'on text-success' : 'off'}`} />
                              </button>{' '}
                              {u.role === 'admin' && (
                                <button className="btn btn-sm btn-light text-danger" onClick={() => setToDelete(u)} title="Supprimer"><i className="bi bi-trash" /></button>
                              )}
                            </>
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
        show={!!toDelete}
        title="Supprimer le compte"
        message={toDelete && <>Supprimer le compte <strong>{toDelete.email}</strong> ?</>}
        confirmLabel="Supprimer"
        loading={saving}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
