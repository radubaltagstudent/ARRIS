export function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

export const pad = (n) => String(n).padStart(2, '0');
export const money = (n) => (Number(n) || 0).toFixed(2) + ' lei';
export const lineTotal = (l) => (Number(l.cantitate) || 0) * (Number(l.pret) || 0) * (1 + (Number(l.tva) || 0) / 100);
export const linesTotal = (ls) => ls.reduce((s, l) => s + lineTotal(l), 0);

export function fmtTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
}
export function fmtDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

export const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
