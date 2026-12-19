import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, Doughnut } from 'react-chartjs-2';
import { statsService } from '../../api/services';
import { useApi } from '../../hooks/useApi';
import { ErrorAlert, Loader, PageHeader, StatCard, NoteBadge } from '../../components/ui';
import { PALETTE, barOptions } from '../../components/charts';
import { formatPrix, formatNote } from '../../utils/format';

function SectionCard({ title, subtitle, action, children }) {
  return (
    <div className="card h-100">
      <div className="card-body p-4">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-4">
          <div>
            <h2 className="h6 fw-semibold mb-1">{title}</h2>
            {subtitle && <div className="small text-muted">{subtitle}</div>}
          </div>
          {action}
        </div>
        {children}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { data, loading, error, reload } = useApi(() => statsService.get(), []);
  const [limitFormations, setLimitFormations] = useState(5);

  if (loading) return <Loader />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;

  const { totaux } = data;
  const displayedFormations =
    limitFormations === 5 ? data.topFormations : data.inscriptionsParFormation.slice(0, 10);

  return (
    <>
      <PageHeader title="Tableau de bord" subtitle="Vue d’ensemble de l’activité de l’école" icon="grid">
        <button className="btn btn-outline-secondary btn-sm" onClick={reload}>
          <i className="bi bi-arrow-clockwise me-1" />Actualiser
        </button>
      </PageHeader>

      {/* Ligne 1 : 4 indicateurs principaux parfaitement alignés */}
      <div className="row g-4 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard icon="people" label="Étudiants" value={totaux.etudiants} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard icon="person-video3" label="Formateurs" value={totaux.formateurs} color="success" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard icon="journal-bookmark" label="Formations" value={totaux.formations} color="warning" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard icon="card-checklist" label="Inscriptions actives" value={totaux.inscriptions} color="info" />
        </div>
      </div>

      {/* Ligne 2 : 2 moyennes clés sans espace vide */}
      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <div className="card">
            <div className="card-body px-4 py-3 d-flex align-items-center justify-content-between">
              <div>
                <div className="small text-muted mb-1">Prix moyen d’une formation</div>
                <div className="fs-4 fw-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatPrix(data.prixMoyen)}
                </div>
              </div>
              <div className="stat-icon text-primary">
                <i className="bi bi-currency-euro" />
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card">
            <div className="card-body px-4 py-3 d-flex align-items-center justify-content-between">
              <div>
                <div className="small text-muted mb-1">Note moyenne générale</div>
                <div className="fs-4 fw-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatNote(data.noteMoyenne)}
                </div>
              </div>
              <div className="stat-icon text-success">
                <i className="bi bi-award" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ligne 3 : 2 graphiques principaux bien aérés */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <SectionCard
            title="Inscriptions par formation"
            subtitle={limitFormations === 5 ? 'Top 5 des formations les plus demandées' : '10 formations les plus demandées'}
            action={
              <div className="btn-group btn-group-sm" role="group" aria-label="Nombre de formations">
                <button
                  type="button"
                  className={`btn ${limitFormations === 5 ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setLimitFormations(5)}
                >
                  Top 5
                </button>
                <button
                  type="button"
                  className={`btn ${limitFormations === 10 ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setLimitFormations(10)}
                >
                  Top 10
                </button>
              </div>
            }
          >
            <div style={{ position: 'relative', height: limitFormations === 5 ? 260 : 320 }}>
              <Bar
                data={{
                  labels: displayedFormations.map((f) => f.titre),
                  datasets: [{
                    label: 'Inscriptions',
                    data: displayedFormations.map((f) => f.count),
                    backgroundColor: PALETTE[0],
                    borderRadius: 5,
                    barThickness: limitFormations === 5 ? 26 : 18,
                  }],
                }}
                options={barOptions(true)}
              />
            </div>
          </SectionCard>
        </div>

        <div className="col-lg-5">
          <SectionCard title="Formations par catégorie" subtitle="Répartition du catalogue actuel">
            <div style={{ position: 'relative', height: 260 }}>
              <Doughnut
                data={{
                  labels: data.formationsParCategorie.map((c) => c.categorie),
                  datasets: [{
                    data: data.formationsParCategorie.map((c) => c.count),
                    backgroundColor: PALETTE,
                    borderWidth: 2,
                    borderColor: '#ffffff',
                  }],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  cutout: '66%',
                  plugins: {
                    legend: { position: 'bottom', labels: { boxWidth: 10, padding: 14, font: { size: 12 } } },
                  },
                }}
              />
            </div>
          </SectionCard>
        </div>
      </div>

      {/* Ligne 4 : classement des étudiants + répartition par niveau séparés proprement */}
      <div className="row g-4">
        <div className="col-lg-7">
          <SectionCard
            title="Top 5 des meilleurs étudiants"
            subtitle="Classement selon la moyenne générale"
            action={<Link to="/etudiants" className="small">Voir tout →</Link>}
          >
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th style={{ width: 44 }}>#</th>
                    <th>Étudiant</th>
                    <th>Niveau</th>
                    <th>Notes</th>
                    <th className="text-end">Moyenne</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topEtudiants.map((e, i) => (
                    <tr key={e._id}>
                      <td className="fw-semibold text-muted">{i + 1}</td>
                      <td>
                        <Link to={`/etudiants/${e._id}`} className="fw-medium text-reset">
                          {e.prenom} {e.nom}
                        </Link>
                      </td>
                      <td><span className="badge text-bg-light border">{e.niveau}</span></td>
                      <td className="text-muted">{e.nbNotes}</td>
                      <td className="text-end"><NoteBadge note={e.moyenne} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>

        <div className="col-lg-5">
          <SectionCard title="Étudiants par niveau" subtitle="Effectifs de L1 à M2">
            <div style={{ position: 'relative', height: 240 }}>
              <Bar
                data={{
                  labels: data.etudiantsParNiveau.map((n) => n.niveau),
                  datasets: [{
                    label: 'Étudiants',
                    data: data.etudiantsParNiveau.map((n) => n.count),
                    backgroundColor: '#111827',
                    borderRadius: 5,
                    maxBarThickness: 38,
                  }],
                }}
                options={barOptions()}
              />
            </div>
          </SectionCard>
        </div>
      </div>
    </>
  );
}
