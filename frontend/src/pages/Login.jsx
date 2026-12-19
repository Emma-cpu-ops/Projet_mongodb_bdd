import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { USE_MOCK } from '../api/client';
import { getDemoAccounts, resetMockDb } from '../api/mock/server';
import { EMAIL_RE } from '../utils/validation';

const SEED_ACCOUNTS = [
  { role: 'admin', label: 'Admin', email: 'admin@ecole.fr', password: 'Admin123!' },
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
      toast.success(`Bienvenue ${u.prenom}.`);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-shell">
      <div className="login-visual">
        <img src="/login-campus.jpg" alt="Bibliothèque universitaire École+" />
        <div className="login-visual-overlay">
          <div className="d-inline-flex align-items-center gap-2 fw-semibold fs-5">
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-2"
              style={{ width: 34, height: 34, background: 'rgba(17,24,39,0.8)', color: '#34d399' }}
            >
              <i className="bi bi-mortarboard" />
            </span>
            <span>École+</span>
          </div>

          <div className="login-visual-caption">
            <h2 className="h2 fw-semibold text-white mb-2" style={{ lineHeight: 1.22, letterSpacing: '-0.02em' }}>
              Toutes vos formations, inscriptions et évaluations au même endroit.
            </h2>
            <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '0.96rem' }}>
              Espace dédié aux administrateurs, formateurs et étudiants.
            </p>
          </div>
        </div>
      </div>

      <main className="login-main">
        <div className="login-panel">
          <div className="d-lg-none d-inline-flex align-items-center gap-2 fw-semibold mb-4">
            <span className="brand-mark"><i className="bi bi-mortarboard" /></span>
            <span>École+</span>
          </div>

          <h1 className="h3 fw-semibold mb-1" style={{ letterSpacing: '-0.025em' }}>Connexion</h1>
          <p className="text-muted small mb-4">
            Saisissez vos identifiants pour accéder à votre espace.
          </p>

          {error && (
            <div className="alert alert-danger py-2 small">
              <i className="bi bi-exclamation-circle me-2" />
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} noValidate>
            <div className="mb-3">
              <label className="form-label" htmlFor="email">Adresse email</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                value={values.email}
                onChange={onChange}
                placeholder="prenom.nom@ecole.fr"
              />
              <div className="invalid-feedback">{errors.email}</div>
            </div>

            <div className="mb-4">
              <label className="form-label" htmlFor="password">Mot de passe</label>
              <div className="input-group has-validation">
                <input
                  id="password"
                  name="password"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                  value={values.password}
                  onChange={onChange}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowPwd((s) => !s)}
                  aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  <i className={`bi bi-eye${showPwd ? '-slash' : ''}`} />
                </button>
                <div className="invalid-feedback">{errors.password}</div>
              </div>
            </div>

            <button className="btn btn-primary w-100 py-2 fw-semibold" disabled={loading}>
              {loading && <span className="spinner-border spinner-border-sm me-2" />}
              Se connecter
            </button>
          </form>

          <div className="mt-4 pt-4 border-top">
            <div className="small text-muted mb-2">
              {USE_MOCK ? 'Comptes de démonstration (mode local)' : 'Accès rapide (comptes de test)'}
            </div>
            <div className="d-grid gap-2" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {demo.map((a) => (
                <button
                  key={a.role}
                  type="button"
                  className="demo-pill text-center"
                  onClick={() => {
                    setValues({ email: a.email, password: a.password });
                    setErrors({});
                    setError('');
                  }}
                >
                  {a.label}
                </button>
              ))}
            </div>
            {USE_MOCK && (
              <button
                type="button"
                className="btn btn-link btn-sm px-0 mt-2"
                onClick={() => {
                  resetMockDb();
                  toast.info('Données de démonstration réinitialisées.');
                }}
              >
                Réinitialiser les données de démo
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
