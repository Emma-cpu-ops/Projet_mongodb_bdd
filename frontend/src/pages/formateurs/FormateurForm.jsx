import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formateurService } from '../../api/services';
import { useToast } from '../../context/ToastContext';
import { ErrorAlert, Field, Loader, PageHeader } from '../../components/ui';
import { SPECIALITES } from '../../utils/constants';
import { validateFormateur } from '../../utils/validation';

const EMPTY = { nom: '', prenom: '', email: '', specialite: '', statut: 'actif', password: '' };

export default function FormateurForm() {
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
    formateurService.get(id)
      .then((f) => setValues({ ...EMPTY, ...f, password: '' }))
      .catch(setServerError)
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validateFormateur(values, isNew);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setServerError(null);
    const payload = {
      nom: values.nom.trim(), prenom: values.prenom.trim(), email: values.email.trim().toLowerCase(),
      specialite: values.specialite.trim(), statut: values.statut,
      ...(isNew && values.password ? { password: values.password } : {}),
    };
    try {
      const saved = isNew ? await formateurService.create(payload) : await formateurService.update(id, payload);
      toast.success(isNew ? 'Formateur ajouté.' : 'Modifications enregistrées.');
      navigate(`/formateurs/${saved._id}`);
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
      <PageHeader title={isNew ? 'Nouveau formateur' : 'Modifier le formateur'} icon={isNew ? 'person-plus' : 'pencil-square'}>
        <Link to="/formateurs" className="btn btn-light"><i className="bi bi-arrow-left me-1" />Retour</Link>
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
            <Field label="Spécialité *" error={errors.specialite} className="col-md-3">
              <input name="specialite" list="specialites" className={cls('specialite')} value={values.specialite} onChange={onChange} />
              <datalist id="specialites">{SPECIALITES.map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
            <Field label="Statut" className="col-md-3">
              <select name="statut" className="form-select" value={values.statut} onChange={onChange}>
                <option value="actif">Actif</option>
                <option value="inactif">Inactif</option>
              </select>
            </Field>
            {isNew && (
              <Field label="Mot de passe initial" error={errors.password} hint="Optionnel : un mot de passe par défaut est attribué sinon.">
                <input name="password" type="password" autoComplete="new-password" className={cls('password')} value={values.password} onChange={onChange} />
              </Field>
            )}
            <div className="col-12 d-flex gap-2 justify-content-end pt-2">
              <Link to="/formateurs" className="btn btn-light">Annuler</Link>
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
