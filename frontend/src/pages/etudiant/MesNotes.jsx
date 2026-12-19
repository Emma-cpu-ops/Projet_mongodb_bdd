import { Bar } from 'react-chartjs-2';
import { meService } from '../../api/services';
import { useApi } from '../../hooks/useApi';
import { EmptyState, ErrorAlert, Loader, NoteBadge, PageHeader, StatCard } from '../../components/ui';
import { barOptions, NOTE_COLORS } from '../../components/charts';
import { formatDate, formatNote } from '../../utils/format';
import { exportToCsv, exportToPdf } from '../../utils/export';

export default function MesNotes() {
  const { data, loading, error, reload } = useApi(() => meService.notes(), []);

  if (loading) return <Loader />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;
  const { notes, moyenne } = data;
  const best = notes.length ? Math.max(...notes.map((n) => n.note)) : null;

  const handleExportCsv = () => {
    exportToCsv('releve_notes', [
      { label: 'Formation', value: (n) => n.formation?.titre || '' },
      { label: 'Catégorie', value: (n) => n.formation?.categorie || '' },
      { label: 'Début', value: (n) => formatDate(n.formation?.dateDebut) },
      { label: 'Fin', value: (n) => formatDate(n.formation?.dateFin) },
      { label: 'Note /20', value: (n) => n.note },
    ], notes);
  };

  return (
    <>
      <div className="print-only mb-3">
        <h2 className="h4 mb-1">Relevé de notes — École+</h2>
        <div className="small text-muted">Moyenne générale : {formatNote(moyenne)} · Édité le {formatDate(new Date().toISOString())}</div>
        <hr />
      </div>
      <PageHeader title="Mes notes" subtitle="Seules vos propres notes sont visibles ici." icon="award">
        {notes.length > 0 && (
          <>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleExportCsv}>
              <i className="bi bi-file-earmark-spreadsheet me-1" />Export CSV
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={exportToPdf}>
              <i className="bi bi-file-earmark-pdf me-1" />Relevé PDF
            </button>
          </>
        )}
      </PageHeader>

      <div className="row g-3 mb-3">
        <div className="col-md-4"><StatCard icon="award" label="Moyenne générale" value={formatNote(moyenne)} /></div>
        <div className="col-md-4"><StatCard icon="journal-check" label="Formations notées" value={notes.length} color="success" /></div>
        <div className="col-md-4"><StatCard icon="trophy" label="Meilleure note" value={formatNote(best)} color="warning" /></div>
      </div>

      {notes.length === 0 ? <EmptyState icon="hourglass" text="Vous n’avez pas encore reçu de note." /> : (
        <div className="row g-3">
          <div className="col-lg-7">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <div className="table-responsive">
                  <table className="table align-middle mb-0">
                    <thead><tr><th>Formation</th><th>Période</th><th>Note</th></tr></thead>
                    <tbody>
                      {notes.map((n) => (
                        <tr key={n._id}>
                          <td className="fw-medium">{n.formation?.titre}<div className="small text-muted">{n.formation?.categorie}</div></td>
                          <td className="small">{formatDate(n.formation?.dateDebut)} → {formatDate(n.formation?.dateFin)}</td>
                          <td><NoteBadge note={n.note} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
          <div className="col-lg-5">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <h2 className="h6 fw-semibold mb-3">Mes notes par formation</h2>
                <div className="chart-box">
                  <Bar
                    data={{
                      labels: notes.map((n) => n.formation?.titre),
                      datasets: [{
                        label: 'Note /20',
                        data: notes.map((n) => n.note),
                        backgroundColor: notes.map((n) => (n.note >= 14 ? NOTE_COLORS.bonne : n.note >= 10 ? NOTE_COLORS.moyenne : NOTE_COLORS.faible)),
                        borderRadius: 6,
                      }],
                    }}
                    options={{ ...barOptions(true), scales: { x: { min: 0, max: 20 }, y: { grid: { display: false } } } }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
