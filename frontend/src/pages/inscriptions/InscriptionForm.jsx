import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { etudiantService, formationService, inscriptionService } from '../../api/services';
import { useToast } from '../../context/ToastContext';
import { ErrorAlert, Field, Loader, PageHeader } from '../../components/ui';
import { formatDate } from '../../utils/format';

const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function InscriptionForm() {
  const navigate = useNavigate();
  const toast = useToast();
  const [etudiants, setEtudiants] = useState([]);
  const [formations, setFormations] = useState([]);
  const [filtreEtu, setFiltreEtu] = useState('');
  const [values, setValues] = useState({ etudiantId: '', formationId: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      etudiantService.list({ statut: 'actif', limit: 200 }),
      formationService.list({ statut: 'ouverte', limit: 200, sort: 'titre' }),
    ])
      .then(([e, f]) => { setEtudiants(e.data); setFormations(f.data); })
      .catch(setServerError)
      .finally(() => setLoading(false));
  }, []);

  const etuFiltres = useMemo(
    () => etudiants.filter((e) => !filtreEtu || norm(`${e.nom} ${e.prenom} ${e.email}`).includes(norm(filtreEtu))),
    [etudiants, filtreEtu],
  );
  const formation = formations.find((f) => f._id === values.formationId);

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!values.etudiantId) errs.etudiantId = 'Choisissez un étudiant.';
    if (!values.formationId) errs.formationId = 'Choisissez une formation.';
    else if (formation?.placesRestantes === 0) errs.formationId = 'Cette formation est complète.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setServerError(null);
    try {
      await inscriptionService.create(values);
      toast.success('Inscription enregistrée.');
      navigate('/inscriptions');
    } catch (err) {
      setServerError(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <>
      <PageHeader title="Inscrire un étudiant" icon="person-plus">
        <Link to="/inscriptions" className="btn btn-light"><i className="bi bi-arrow-left me-1" />Retour</Link>
      </PageHeader>
      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <ErrorAlert error={serverError} />
          <form onSubmit={onSubmit} noValidate className="row g-3">
            <Field label="Étudiant *" error={errors.etudiantId}>
              <input className="form-control mb-2" placeholder="Filtrer les étudiants…" value={filtreEtu} onChange={(e) => setFiltreEtu(e.target.value)} />
              <select size={8} className={`form-select ${errors.etudiantId ? 'is-invalid' : ''}`} value={values.etudiantId}
                onChange={(e) => setValues((v) => ({ ...v, etudiantId: e.target.value }))}>
                {etuFiltres.map((e) => <option key={e._id} value={e._id}>{e.nom} {e.prenom} — {e.niveau} — {e.email}</option>)}
              </select>
            </Field>
            <Field label="Formation (ouvertes uniquement) *" error={errors.formationId}>
              <select className={`form-select ${errors.formationId ? 'is-invalid' : ''}`} value={values.formationId}
                onChange={(e) => setValues((v) => ({ ...v, formationId: e.target.value }))}>
                <option value="">Choisir…</option>
                {formations.map((f) => (
                  <option key={f._id} value={f._id} disabled={f.placesRestantes === 0}>
                    {f.titre} — {f.placesRestantes === 0 ? 'complet' : `${f.placesRestantes} place(s)`}
                  </option>
                ))}
              </select>
              {formation && (
                <div className="alert alert-light border small mt-2 mb-0">
                  <strong>{formation.titre}</strong><br />
                  {formatDate(formation.dateDebut)} → {formatDate(formation.dateFin)} · {formation.nbInscrits}/{formation.capaciteMax} inscrits
                </div>
              )}
            </Field>
            <div className="col-12 small text-muted">
              <i className="bi bi-info-circle me-1" />Règles vérifiées : un étudiant ne peut pas être inscrit deux fois à la même formation, et la capacité maximale ne peut pas être dépassée.
            </div>
            <div className="col-12 d-flex gap-2 justify-content-end">
              <Link to="/inscriptions" className="btn btn-light">Annuler</Link>
              <button className="btn btn-primary" disabled={saving}>
                {saving && <span className="spinner-border spinner-border-sm me-2" />}Inscrire
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
