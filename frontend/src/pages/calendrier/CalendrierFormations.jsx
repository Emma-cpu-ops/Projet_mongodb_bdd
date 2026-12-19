import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formationService } from '../../api/services';
import { useApi } from '../../hooks/useApi';
import { ErrorAlert, Loader, PageHeader } from '../../components/ui';
import { exportToPdf } from '../../utils/export';

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const MONTHS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

function pad(n) {
  return String(n).padStart(2, '0');
}

function toIsoDay(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function CalendrierFormations() {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const { data, loading, error, reload } = useApi(
    () => formationService.list({ limit: 200, sort: 'dateDebut' }),
    [],
  );

  const formations = data?.data || [];

  const days = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Lundi = 0
    const gridStart = new Date(year, month, 1 - startOffset);
    return Array.from({ length: 42 }, (_, idx) => {
      const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + idx);
      return {
        date,
        iso: toIsoDay(date),
        inMonth: date.getMonth() === month,
      };
    });
  }, [cursor]);

  const eventsByDay = useMemo(() => {
    const map = new Map();
    for (const f of formations) {
      if (!f.dateDebut) continue;
      const key = String(f.dateDebut).slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(f);
    }
    return map;
  }, [formations]);

  const todayIso = toIsoDay(new Date());
  const prevMonth = () => setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1));
  const nextMonth = () => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1));
  const goToday = () => {
    const now = new Date();
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
  };

  if (loading) return <Loader />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;

  return (
    <>
      <PageHeader
        title="Calendrier des formations"
        subtitle="Dates de début des sessions planifiées"
        icon="calendar3"
      >
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={exportToPdf}>
          <i className="bi bi-printer me-1" />Imprimer / PDF
        </button>
      </PageHeader>

      <div className="card">
        <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
          <div className="fw-semibold fs-6">
            {MONTHS_FR[cursor.getMonth()]} {cursor.getFullYear()}
          </div>
          <div className="btn-group btn-group-sm no-print">
            <button type="button" className="btn btn-outline-secondary" onClick={prevMonth}>
              <i className="bi bi-chevron-left" />
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={goToday}>
              Aujourd’hui
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={nextMonth}>
              <i className="bi bi-chevron-right" />
            </button>
          </div>
        </div>

        <div className="calendar-grid">
          {WEEKDAYS.map((w) => (
            <div key={w} className="calendar-weekday">{w}</div>
          ))}
          {days.map((d) => {
            const list = eventsByDay.get(d.iso) || [];
            return (
              <div
                key={d.iso}
                className={`calendar-cell ${d.inMonth ? '' : 'muted'} ${d.iso === todayIso ? 'today' : ''}`}
              >
                <span className="calendar-day">{d.date.getDate()}</span>
                {list.slice(0, 3).map((f) => (
                  <Link
                    key={f._id}
                    to={`/formations/${f._id}`}
                    className="calendar-event"
                    title={`${f.titre} (${f.categorie})`}
                  >
                    {f.titre}
                  </Link>
                ))}
                {list.length > 3 && (
                  <span className="text-muted" style={{ fontSize: '0.68rem' }}>
                    +{list.length - 3} autre(s)
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
