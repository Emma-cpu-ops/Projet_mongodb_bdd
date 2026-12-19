// Enregistrement des éléments Chart.js utilisés dans l'application
import {
  Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend,
} from 'chart.js';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);
ChartJS.defaults.font.family = "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
ChartJS.defaults.color = '#6e6a85';
ChartJS.defaults.borderColor = '#efebf8';
ChartJS.defaults.plugins.tooltip.backgroundColor = '#2e1065';
ChartJS.defaults.plugins.tooltip.padding = 10;
ChartJS.defaults.plugins.tooltip.cornerRadius = 8;

// Palette du thème « violet moderne » (le violet en premier, puis des couleurs vives qui s'accordent avec lui)
export const PALETTE = ['#7c3aed', '#ec4899', '#f59e0b', '#06b6d4', '#10b981', '#a855f7', '#f43f5e', '#6366f1'];

// Couleurs des notes, identiques à celles des badges
export const NOTE_COLORS = { bonne: '#10b981', moyenne: '#7c3aed', faible: '#f43f5e' };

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
