// Enregistrement des éléments Chart.js utilisés dans l'application
import {
  Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend,
} from 'chart.js';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);
ChartJS.defaults.font.family = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
ChartJS.defaults.color = '#6b7280';
ChartJS.defaults.borderColor = '#f3f4f6';
ChartJS.defaults.plugins.tooltip.backgroundColor = '#111827';
ChartJS.defaults.plugins.tooltip.padding = 10;
ChartJS.defaults.plugins.tooltip.cornerRadius = 6;

// Palette émeraude / charbon / sarcelle / ambre
export const PALETTE = ['#059669', '#111827', '#0284c7', '#d97706', '#6b7280', '#0d9488', '#dc2626', '#4b5563'];

export const NOTE_COLORS = { bonne: '#059669', moyenne: '#0284c7', faible: '#dc2626' };

export const barOptions = (horizontal = false) => ({
  indexAxis: horizontal ? 'y' : 'x',
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { display: horizontal }, ticks: { precision: 0 } },
    y: { grid: { display: !horizontal }, ticks: { precision: 0 }, beginAtZero: true },
  },
});
