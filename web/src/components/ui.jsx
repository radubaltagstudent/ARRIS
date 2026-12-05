import React, { useEffect } from 'react';
import { STATUS } from '../util';

const P = {
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  plus: 'M12 5v14M5 12h14',
  check: 'M14 3H6v18h12V7l-4-4zm0 0v4h4M9 14l2 2 4-4',
  money: 'M3 6h18v12H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 12h.01M18 12h.01',
  tag: 'M3 12V4h8l10 10-8 8L3 12zM7.5 8.5h.01',
  spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6z',
  out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm9 2-4-4',
  chevron: 'M9 6l6 6-6 6',
  back: 'M15 6l-6 6 6 6',
  alert: 'M12 4 2.5 20h19L12 4zm0 6v4m0 3h.01',
  trash: 'M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v5m4-5v5',
  send: 'M4 12 20 4l-5 16-3-7-8-1zm8 1 8-9',
  file: 'M14 3H6v18h12V7l-4-4zm0 0v4h4M9 13h6M9 17h6',
  close: 'M6 6l12 12M18 6 6 18',
  home: 'M3 11 12 4l9 7v9H3zM9 20v-6h6v6',
  users: 'M17 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm11 9v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  key: 'M15 7a4 4 0 1 1-3.4 6L4 20.6V21h3v-2h2v-2h2l1.4-1.4A4 4 0 0 1 15 7zm1.5 1.5h.01',
  copy: 'M9 9h11v11H9zM5 15V4h11',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
};

export const Icon = ({ name, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={P[name]} />
  </svg>
);

export const initiale = (n) => (n || '?').split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export const Avatar = ({ nume }) => <span className="avatar" aria-hidden="true">{initiale(nume)}</span>;

export const StatusBadge = ({ status }) => (
  <span className="badge" style={{ '--c': STATUS[status]?.color }}>{STATUS[status]?.label || status}</span>
);

export const PageHead = ({ title, sub, children }) => (
  <header className="pagehead">
    <div>
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
    {children && <div className="row">{children}</div>}
  </header>
);

export const Empty = ({ title, children }) => (
  <div className="empty">
    <b>{title}</b>
    {children && <div>{children}</div>}
  </div>
);

export const Skeleton = ({ rows = 4 }) => (
  <div className="skeleton" role="status" aria-label="Se încarcă">
    {Array.from({ length: rows }, (_, i) => <i key={i} />)}
  </div>
);

export function Lightbox({ url, onClose }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Poză mărită" onClick={onClose}>
      <img src={url} alt="Poză mărită" onClick={(e) => e.stopPropagation()} />
      <div className="row" onClick={(e) => e.stopPropagation()}>
        <a className="btn ghost" href={url} target="_blank" rel="noreferrer">Deschide originalul</a>
        <button autoFocus onClick={onClose}>Închide</button>
      </div>
    </div>
  );
}
