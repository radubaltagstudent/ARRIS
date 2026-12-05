// Tema FillTrack: minimalist, negru spre gri, un singur albastru care arată ce urmează.
// Valorile vin din design system-ul FillTrack (tema „dark”). Se schimbă doar aici.
export const C = {
  bg: '#18181B',        // fundalul ecranelor
  surface: '#27272A',   // carduri, bara de sincronizare, dialoguri
  line: '#3F3F46',      // linia de sub câmpuri, marginea cardurilor
  text: '#FAFAFA',      // text principal
  muted: '#A1A1AA',     // text secundar
  hint: '#71717A',      // placeholder și iconițe (nu pentru text de citit)
  accent: '#60A5FA',    // albastrul de accent: focus, linkuri, acțiunea de teren
  onAccent: '#18181B',  // text pe accent
  btn: '#FAFAFA',       // butonul principal
  btnText: '#18181B',
  danger: '#F87171',
  ok: '#4ADE80',
  warn: '#FBBF24',
  info: '#38BDF8',
  onSignal: '#18181B',  // text pe chipuri pline de status și pe danger
  scrim: 'rgba(0,0,0,0.6)',
};

export const R = { sm: 8, md: 10, lg: 12, xl: 14, xxl: 16, pill: 999 };
export const CONTROL_H = 54;

export const STATUS = {
  programata: { label: 'Programată', color: '#A1A1AA' },
  in_lucru: { label: 'În lucru', color: '#60A5FA' },
  semnata: { label: 'Semnată', color: '#34D399' },
  facturata: { label: 'Facturată', color: '#A78BFA' },
  incasata: { label: 'Încasată', color: '#4ADE80' },
  finalizata: { label: 'Finalizată', color: '#38BDF8' },
};

export const TIP = { revizie: 'Revizie', reparatie: 'Reparație', montaj: 'Montaj', verificare: 'Verificare' };
