const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
const prixFmt = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export const formatDate = (d) => (d ? dateFmt.format(new Date(d)) : '—');
export const formatPrix = (p) => (p == null ? '—' : prixFmt.format(p));
export const formatNote = (n) => (n == null ? '—' : `${Number(n).toFixed(2).replace(/\.?0+$/, '')}/20`);
export const fullName = (p) => (p ? `${p.prenom || ''} ${p.nom || ''}`.trim() || '—' : '—');
export const todayIso = () => new Date().toISOString().slice(0, 10);
export const noteColor = (n) => (n == null ? 'secondary' : n >= 14 ? 'success' : n >= 10 ? 'primary' : 'danger');
