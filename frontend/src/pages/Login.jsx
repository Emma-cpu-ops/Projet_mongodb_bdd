import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { USE_MOCK } from '../api/client';
import { getDemoAccounts, resetMockDb } from '../api/mock/server';
import { EMAIL_RE } from '../utils/validation';

const SEED_ACCOUNTS = [
  { role: 'admin', label: 'Administrateur', email: 'admin@ecole.fr', password: 'Admin123!' },
  { role: 'formateur', label: 'Formateur', email: 'lucas.bernard.f1@ecole.fr', password: 'Formateur123!' },
  { role: 'etudiant', label: 'Étudiant', email: 'sarah.guerin.e1@etu.ecole.fr', password: 'Etudiant123!' },
];

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  // Mode démo : comptes générés dans le navigateur. Mode backend : comptes créés par db/02_seed.js
  const demo = USE_MOCK ? getDemoAccounts() : SEED_ACCOUNTS;

  if (user) return <Navigate to="/" replace />;

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!EMAIL_RE.test(values.email.trim())) errs.email = 'Adresse email invalide.';
    if (!values.password) errs.password = 'Le mot de passe est obligatoire.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    setError('');
    try {
      const u = await login(values.email.trim(), values.password);
      toast.success(`Bienvenue ${u.prenom} !`);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-bg d-flex align-items-center justify-content-center p-3">
      <div className="card border-0 shadow-lg" style={{ maxWidth: 440, width: '100%' }}>
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="display-6 text-primary"><i className="bi bi-mortarboard-fill" /></div>
            <h1 className="h4 fw-bold mb-1">École+</h1>
            <p className="text-muted mb-0">Connectez-vous à votre espace</p>
          </div>

          {error && <div className="alert alert-danger py-2"><i className="bi bi-x-circle me-2" />{error}</div>}

          <form onSubmit={onSubmit} noValidate>
            <div className="mb-3">
              <label className="form-label" htmlFor="email">Email</label>
              <input id="email" name="email" type="email" autoComplete="username"
                className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                value={values.email} onChange={onChange} placeholder="prenom.nom@ecole.fr" />
              <div className="invalid-feedback">{errors.email}</div>
            </div>
            <div className="mb-4">
              <label className="form-label" htmlFor="password">Mot de passe</label>
              <div className="input-group has-validation">
                <input id="password" name="password" type={showPwd ? 'text' : 'password'} autoComplete="current-password"
                  className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                  value={values.password} onChange={onChange} />
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowPwd((s) => !s)}
                  aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
                  <i className={`bi bi-eye${showPwd ? '-slash' : ''}`} />
                </button>
                <div className="invalid-feedback">{errors.password}</div>
              </div>
            </div>
            <button className="btn btn-primary w-100 py-2" disabled={loading}>
              {loading && <span className="spinner-border spinner-border-sm me-2" />}
              Se connecter
            </button>
          </form>

          {/* Comptes de connexion : affichés seulement en mode démo (VITE_USE_MOCK=true) */}
          {USE_MOCK && (
          <div className="mt-4 pt-3 border-top">
              <div className="small text-muted mb-2">
                <i className="bi bi-info-circle me-1" />
                {USE_MOCK ? 'Comptes de démonstration (données fictives)' : 'Comptes de la base MongoDB (db/02_seed.js)'}
              </div>
              <div className="d-grid gap-2">
                {demo.map((a) => (
                  <button key={a.role} type="button" className="btn btn-sm btn-light text-start"
                    onClick={() => { setValues({ email: a.email, password: a.password }); setErrors({}); setError(''); }}>
                    <strong>{a.label}</strong>
                    <span className="d-block small text-muted text-truncate">{a.email} / {a.password}</span>
                  </button>
                ))}
              </div>
              {USE_MOCK && (
                <button type="button" className="btn btn-link btn-sm px-0 mt-2"
                  onClick={() => { resetMockDb(); toast.info('Données de démonstration réinitialisées.'); }}>
                  Réinitialiser les données de démo
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
