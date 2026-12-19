import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { etudiantService } from '../../api/services';
import { useToast } from '../../context/ToastContext';
import { ErrorAlert, Field, Loader, PageHeader } from '../../components/ui';
import { NIVEAUX } from '../../utils/constants';
import { validateEtudiant } from '../../utils/validation';

const EMPTY = { nom: '', prenom: '', email: '', niveau: '', statut: 'actif', password: '' };

export default function EtudiantForm() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useToast();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isNew) return;
    etudiantService.get(id)
      .then((e) => setValues({ ...EMPTY, ...e, password: '' }))
      .catch(setServerError)
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validateEtudiant(values, isNew);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setServerError(null);
    const payload = {
      nom: values.nom.trim(), prenom: values.prenom.trim(), email: values.email.trim().toLowerCase(),
      niveau: values.niveau, statut: values.statut,
      ...(isNew && values.password ? { password: values.password } : {}),
    };
    try {
      const saved = isNew ? await etudiantService.create(payload) : await etudiantService.update(id, payload);
      toast.success(isNew ? 'Étudiant ajouté avec succès.' : 'Modifications enregistrées.');
      navigate(`/etudiants/${saved._id}`);
    } catch (err) {
      setServerError(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;
  const cls = (name) => `form-control ${errors[name] ? 'is-invalid' : ''}`;

  return (
    <>
      <PageHeader title={isNew ? 'Nouvel étudiant' : 'Modifier l’étudiant'} icon={isNew ? 'person-plus' : 'pencil-square'}>
        <Link to="/etudiants" className="btn btn-light"><i className="bi bi-arrow-left me-1" />Retour</Link>
      </PageHeader>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <ErrorAlert error={serverError} />
          <form onSubmit={onSubmit} noValidate className="row g-3">
            <Field label="Nom *" error={errors.nom}><input name="nom" className={cls('nom')} value={values.nom} onChange={onChange} maxLength={60} /></Field>
            <Field label="Prénom *" error={errors.prenom}><input name="prenom" className={cls('prenom')} value={values.prenom} onChange={onChange} maxLength={60} /></Field>
            <Field label="Email *" error={errors.email} hint="Doit être unique.">
              <input name="email" type="email" className={cls('email')} value={values.email} onChange={onChange} />
            </Field>
            <Field label="Niveau *" error={errors.niveau} className="col-md-3">
              <select name="niveau" className={`form-select ${errors.niveau ? 'is-invalid' : ''}`} value={values.niveau} onChange={onChange}>
                <option value="">Choisir…</option>
                {NIVEAUX.map((n) => <option key={n}>{n}</option>)}
              </select>
            </Field>
            <Field label="Statut" className="col-md-3">
              <select name="statut" className="form-select" value={values.statut} onChange={onChange}>
                <option value="actif">Actif</option>
                <option value="inactif">Inactif</option>
                <option value="diplome">Diplômé</option>
              </select>
            </Field>
            {isNew && (
              <Field label="Mot de passe initial" error={errors.password} hint="Optionnel : un mot de passe par défaut est attribué sinon.">
                <input name="password" type="password" autoComplete="new-password" className={cls('password')} value={values.password} onChange={onChange} />
              </Field>
            )}
            <div className="col-12 d-flex gap-2 justify-content-end pt-2">
              <Link to="/etudiants" className="btn btn-light">Annuler</Link>
              <button className="btn btn-primary" disabled={saving}>
                {saving && <span className="spinner-border spinner-border-sm me-2" />}
                {isNew ? 'Ajouter' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
