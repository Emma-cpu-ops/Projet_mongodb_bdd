import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formationService } from '../../api/services';
import { useApi, useDebounce } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { EmptyState, ErrorAlert, Loader, PageHeader, Pagination, StatusBadge, CategoryBadge, categoryColors } from '../../components/ui';
import { CATEGORIES, STATUTS_FORMATION, label } from '../../utils/constants';
import { formatDate, formatPrix, fullName } from '../../utils/format';

const SORTS = [
  { value: 'dateDebut', label: 'Date de début (proche)' },
  { value: '-dateDebut', label: 'Date de début (lointaine)' },
  { value: 'titre', label: 'Titre (A → Z)' },
  { value: 'prix', label: 'Prix croissant' },
  { value: '-prix', label: 'Prix décroissant' },
  { value: '-placesRestantes', label: 'Places disponibles' },
];

export default function FormationsList() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [filters, setFilters] = useState({
    search: '', categorie: '', statut: user.role === 'etudiant' ? 'ouverte' : '', prixMin: '', prixMax: '', sort: 'dateDebut',
  });
  const [page, setPage] = useState(1);
  const search = useDebounce(filters.search);
  const prixMin = useDebounce(filters.prixMin);
  const prixMax = useDebounce(filters.prixMax);

  const { data, loading, error, reload } = useApi(
    () => formationService.list({ ...filters, search, prixMin, prixMax, page, limit: 12 }),
    [search, filters.categorie, filters.statut, prixMin, prixMax, filters.sort, page],
  );

  const set = (name) => (e) => { setFilters((f) => ({ ...f, [name]: e.target.value })); setPage(1); };
  const reset = () => { setFilters({ search: '', categorie: '', statut: '', prixMin: '', prixMax: '', sort: 'dateDebut' }); setPage(1); };

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Formations' : 'Catalogue des formations'}
        subtitle={isAdmin ? 'Créer, modifier et suivre les formations' : 'Recherchez et filtrez les formations proposées'}
        icon="journal-bookmark"
      >
        {isAdmin && <Link to="/formations/nouvelle" className="btn btn-primary"><i className="bi bi-plus-lg me-1" />Nouvelle formation</Link>}
      </PageHeader>

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body">
          <div className="row g-2">
            <div className="col-lg-4">
              <div className="input-group">
                <span className="input-group-text bg-white"><i className="bi bi-search" /></span>
                <input className="form-control" placeholder="Titre, description…" value={filters.search} onChange={set('search')} />
              </div>
            </div>
            <div className="col-6 col-lg-2">
              <select className="form-select" value={filters.categorie} onChange={set('categorie')} aria-label="Catégorie">
                <option value="">Catégories</option>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-6 col-lg-2">
              <select className="form-select" value={filters.statut} onChange={set('statut')} aria-label="Statut">
                <option value="">Tous statuts</option>
                {STATUTS_FORMATION.map((s) => <option key={s} value={s}>{label(s)}</option>)}
              </select>
            </div>
            <div className="col-6 col-lg-2">
              <div className="input-group">
                <input type="number" min="0" className="form-control" placeholder="Min €" value={filters.prixMin} onChange={set('prixMin')} aria-label="Prix minimum" />
                <input type="number" min="0" className="form-control" placeholder="Max €" value={filters.prixMax} onChange={set('prixMax')} aria-label="Prix maximum" />
              </div>
            </div>
            <div className="col-6 col-lg-2">
              <select className="form-select" value={filters.sort} onChange={set('sort')} aria-label="Trier par">
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>
          <button className="btn btn-link btn-sm px-0 mt-1" onClick={reset}>Réinitialiser les filtres</button>
        </div>
      </div>

      <ErrorAlert error={error} onRetry={reload} />
      {loading && !data ? <Loader /> : data && (
        data.data.length === 0 ? <EmptyState icon="journal-x" text="Aucune formation ne correspond à vos critères." /> : (
          <div className={`row g-3 ${loading ? 'opacity-50' : ''}`}>
            {data.data.map((f) => (
              <div key={f._id} className="col-md-6 col-xl-4">
                <div className="card formation-card border-0 shadow-sm h-100" style={{ "--cat-color": categoryColors(f.categorie)[1] }}>
                  <div className="card-body d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <CategoryBadge value={f.categorie} />
                      <StatusBadge value={f.statut} />
                    </div>
                    <h2 className="h6 fw-semibold mb-1">
                      <Link to={`/formations/${f._id}`} className="text-reset">{f.titre}</Link>
                    </h2>
                    <p className="small text-muted mb-3 flex-grow-1">{f.description}</p>
                    <ul className="list-unstyled small mb-3">
                      <li><i className="bi bi-person me-2 text-muted" />{fullName(f.formateur)}</li>
                      <li><i className="bi bi-calendar3 me-2 text-muted" />{formatDate(f.dateDebut)} → {formatDate(f.dateFin)}</li>
                      <li><i className="bi bi-clock me-2 text-muted" />{f.dureeHeures} h</li>
                    </ul>
                    <div className="mb-2">
                      <div className="d-flex justify-content-between small mb-1">
                        <span>{f.nbInscrits}/{f.capaciteMax} inscrits</span>
                        <span className={f.placesRestantes === 0 ? 'text-danger fw-semibold' : 'text-muted'}>
                          {f.placesRestantes === 0 ? 'Complet' : `${f.placesRestantes} place(s)`}
                        </span>
                      </div>
                      <div className="progress" style={{ height: 6 }} role="progressbar" aria-valuenow={f.nbInscrits} aria-valuemax={f.capaciteMax}>
                        <div className={`progress-bar ${f.placesRestantes === 0 ? 'bg-danger' : ''}`} style={{ width: `${(f.nbInscrits / f.capaciteMax) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                  <div className="card-footer bg-white border-0 d-flex justify-content-between align-items-center pt-0 pb-3">
                    <span className="fs-5 fw-bold">{formatPrix(f.prix)}</span>
                    <div className="d-flex gap-1">
                      {isAdmin && <Link to={`/formations/${f._id}/modifier`} className="btn btn-sm btn-light" title="Modifier"><i className="bi bi-pencil" /></Link>}
                      <Link to={`/formations/${f._id}`} className="btn btn-sm btn-outline-primary">Détails</Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
      {data && <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />}
    </>
  );
}
