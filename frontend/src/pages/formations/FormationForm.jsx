import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formateurService, formationService } from '../../api/services';
import { useToast } from '../../context/ToastContext';
import { ErrorAlert, Field, Loader, PageHeader } from '../../components/ui';
import { CATEGORIES, STATUTS_FORMATION, label } from '../../utils/constants';
import { validateFormation } from '../../utils/validation';

const EMPTY = {
  titre: '', description: '', categorie: '', prix: '', dureeHeures: '', capaciteMax: '',
  formateurId: '', dateDebut: '', dateFin: '', statut: 'ouverte',
};

export default function FormationForm() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useToast();
  const [values, setValues] = useState(EMPTY);
  const [formateurs, setFormateurs] = useState([]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      formateurService.list({ limit: 200 }),
      isNew ? Promise.resolve(null) : formationService.get(id),
    ])
      .then(([fs, f]) => {
        setFormateurs(fs.data);
        if (f) {
          const { formateur, nbInscrits, placesRestantes, moyenne, ...rest } = f;
          setValues({ ...EMPTY, ...rest });
        }
      })
      .catch(setServerError)
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validateFormation(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setServerError(null);
    const payload = {
      titre: values.titre.trim(),
      description: values.description.trim(),
      categorie: values.categorie,
      prix: Number(values.prix),
      dureeHeures: Number(values.dureeHeures),
      capaciteMax: Number(values.capaciteMax),
      formateurId: values.formateurId,
      dateDebut: values.dateDebut,
      dateFin: values.dateFin,
      statut: values.statut,
    };
    try {
      const saved = isNew ? await formationService.create(payload) : await formationService.update(id, payload);
      toast.success(isNew ? 'Formation créée.' : 'Formation mise à jour.');
      navigate(`/formations/${saved._id}`);
    } catch (err) {
      setServerError(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;
  const cls = (name, base = 'form-control') => `${base} ${errors[name] ? 'is-invalid' : ''}`;
  const actifs = formateurs.filter((f) => f.statut === 'actif' || f._id === values.formateurId);

  return (
    <>
      <PageHeader title={isNew ? 'Nouvelle formation' : 'Modifier la formation'} icon={isNew ? 'journal-plus' : 'pencil-square'}>
        <Link to={isNew ? '/formations' : `/formations/${id}`} className="btn btn-light"><i className="bi bi-arrow-left me-1" />Retour</Link>
      </PageHeader>
      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <ErrorAlert error={serverError} />
          <form onSubmit={onSubmit} noValidate className="row g-3">
            <Field label="Titre *" error={errors.titre} className="col-md-8">
              <input name="titre" className={cls('titre')} value={values.titre} onChange={onChange} maxLength={120} />
            </Field>
            <Field label="Catégorie *" error={errors.categorie} className="col-md-4">
              <select name="categorie" className={cls('categorie', 'form-select')} value={values.categorie} onChange={onChange}>
                <option value="">Choisir…</option>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Description *" error={errors.description} className="col-12">
              <textarea name="description" rows={3} className={cls('description')} value={values.description} onChange={onChange} maxLength={1000} />
            </Field>
            <Field label="Prix (€) *" error={errors.prix} className="col-6 col-md-3">
              <input name="prix" type="number" min="0" step="10" className={cls('prix')} value={values.prix} onChange={onChange} />
            </Field>
            <Field label="Durée (heures) *" error={errors.dureeHeures} className="col-6 col-md-3">
              <input name="dureeHeures" type="number" min="1" step="1" className={cls('dureeHeures')} value={values.dureeHeures} onChange={onChange} />
            </Field>
            <Field label="Capacité maximale *" error={errors.capaciteMax} className="col-6 col-md-3">
              <input name="capaciteMax" type="number" min="1" step="1" className={cls('capaciteMax')} value={values.capaciteMax} onChange={onChange} />
            </Field>
            <Field label="Statut" className="col-6 col-md-3">
              <select name="statut" className="form-select" value={values.statut} onChange={onChange}>
                {STATUTS_FORMATION.map((s) => <option key={s} value={s}>{label(s)}</option>)}
              </select>
            </Field>
            <Field label="Formateur responsable *" error={errors.formateurId}>
              <select name="formateurId" className={cls('formateurId', 'form-select')} value={values.formateurId} onChange={onChange}>
                <option value="">Choisir…</option>
                {actifs.map((f) => <option key={f._id} value={f._id}>{f.nom} {f.prenom} — {f.specialite}</option>)}
              </select>
            </Field>
            <Field label="Date de début *" error={errors.dateDebut} className="col-6 col-md-3">
              <input name="dateDebut" type="date" className={cls('dateDebut')} value={values.dateDebut} onChange={onChange} />
            </Field>
            <Field label="Date de fin *" error={errors.dateFin} className="col-6 col-md-3">
              <input name="dateFin" type="date" min={values.dateDebut} className={cls('dateFin')} value={values.dateFin} onChange={onChange} />
            </Field>
            <div className="col-12 d-flex gap-2 justify-content-end pt-2">
              <Link to={isNew ? '/formations' : `/formations/${id}`} className="btn btn-light">Annuler</Link>
              <button className="btn btn-primary" disabled={saving}>
                {saving && <span className="spinner-border spinner-border-sm me-2" />}
                {isNew ? 'Créer la formation' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
