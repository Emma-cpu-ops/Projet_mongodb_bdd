/**
 * Exporte un tableau d'objets en fichier CSV compatible Excel (UTF-8 BOM + séparateur ";").
 * @param {string} filename Nom du fichier (sans .csv ou avec)
 * @param {Array<{ label: string, value: (row: any) => any }>} columns Définition des colonnes
 * @param {Array<any>} rows Données à exporter
 */
export function exportToCsv(filename, columns, rows) {
  const escapeCell = (val) => {
    if (val === null || val === undefined) return '';
    const str = String(val).replace(/\r?\n/g, ' ');
    if (str.includes(';') || str.includes('"')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = columns.map((c) => escapeCell(c.label)).join(';');
  const body = rows.map((row) => columns.map((c) => escapeCell(c.value(row))).join(';'));
  const csvContent = '\uFEFF' + [header, ...body].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Déclenche l'export PDF propre via la feuille @media print du navigateur.
 */
export function exportToPdf() {
  window.print();
}
