import { Link } from 'react-router-dom';
import { Bar, Doughnut } from 'react-chartjs-2';
import { statsService } from '../../api/services';
import { useApi } from '../../hooks/useApi';
import { ErrorAlert, Loader, PageHeader, StatCard, NoteBadge } from '../../components/ui';
import { PALETTE, barOptions } from '../../components/charts';
import { formatPrix, formatNote } from '../../utils/format';

function ChartCard({ title, children, footer }) {
  return (
    <div className="card border-0 shadow-sm h-100">
      <div className="card-body">
        <h2 className="h6 fw-semibold mb-3">{title}</h2>
        <div className="chart-box">{children}</div>
        {footer}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { data, loading, error, reload } = useApi(() => statsService.get(), []);

  if (loading) return <Loader />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;

  const { totaux } = data;
  const top10 = data.inscriptionsParFormation.slice(0, 10);

  return (
    <>
      <PageHeader title="Tableau de bord" subtitle="Vue d’ensemble de la plateforme" icon="speedometer2">
        <button className="btn btn-outline-primary" onClick={reload}><i className="bi bi-arrow-clockwise me-1" />Actualiser</button>
      </PageHeader>

      <div className="row g-3 mb-3">
        <div className="col-6 col-lg-3"><StatCard icon="people" label="Étudiants" value={totaux.etudiants} /></div>
        <div className="col-6 col-lg-3"><StatCard icon="person-video3" label="Formateurs" value={totaux.formateurs} color="success" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="journal-bookmark" label="Formations" value={totaux.formations} color="warning" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="card-checklist" label="Inscriptions" value={totaux.inscriptions} color="danger" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="currency-euro" label="Prix moyen d’une formation" value={formatPrix(data.prixMoyen)} color="info" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="award" label="Note moyenne générale" value={formatNote(data.noteMoyenne)} color="secondary" /></div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-lg-8">
          <ChartCard title="Inscriptions par formation (10 premières)">
            <Bar
              data={{
                labels: top10.map((f) => f.titre),
                datasets: [{ label: 'Inscriptions', data: top10.map((f) => f.count), backgroundColor: PALETTE[0], borderRadius: 6 }],
              }}
              options={barOptions()}
            />
          </ChartCard>
        </div>
        <div className="col-lg-4">
          <ChartCard title="Formations par catégorie">
            <Doughnut
              data={{
                labels: data.formationsParCategorie.map((c) => c.categorie),
                datasets: [{ data: data.formationsParCategorie.map((c) => c.count), backgroundColor: PALETTE, borderWidth: 2 }],
              }}
              options={{ responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } } } }}
            />
          </ChartCard>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <ChartCard title="Top 5 des formations les plus demandées">
            <Bar
              data={{
                labels: data.topFormations.map((f) => f.titre),
                datasets: [{ label: 'Inscriptions', data: data.topFormations.map((f) => f.count), backgroundColor: PALETTE[1], borderRadius: 6 }],
              }}
              options={barOptions(true)}
            />
          </ChartCard>
        </div>
        <div className="col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <h2 className="h6 fw-semibold mb-3">Top 5 des meilleurs étudiants</h2>
              <div className="table-responsive">
                <table className="table align-middle mb-3">
                  <thead><tr><th>#</th><th>Étudiant</th><th>Niveau</th><th>Notes</th><th>Moyenne</th></tr></thead>
                  <tbody>
                    {data.topEtudiants.map((e, i) => (
                      <tr key={e._id}>
                        <td className="fw-bold text-muted">{i + 1}</td>
                        <td><Link to={`/etudiants/${e._id}`}>{e.prenom} {e.nom}</Link></td>
                        <td>{e.niveau}</td>
                        <td>{e.nbNotes}</td>
                        <td><NoteBadge note={e.moyenne} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h2 className="h6 fw-semibold mb-2">Étudiants par niveau</h2>
              <div style={{ height: 120 }}>
                <Bar
                  data={{
                    labels: data.etudiantsParNiveau.map((n) => n.niveau),
                    datasets: [{ label: 'Étudiants', data: data.etudiantsParNiveau.map((n) => n.count), backgroundColor: PALETTE[4], borderRadius: 4 }],
                  }}
                  options={barOptions()}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
