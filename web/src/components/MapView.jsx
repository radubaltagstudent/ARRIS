import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { STATUS, isLate } from '../util';
import { initiale } from './ui';

const pin = (color, late) =>
  L.divIcon({
    className: '',
    html: `<div class="pin${late ? ' late' : ''}" style="--c:${color}"><i></i></div>`,
    iconSize: [30, 38],
    iconAnchor: [15, 36],
    tooltipAnchor: [0, -26],
  });

const techPin = (nume, live) =>
  L.divIcon({
    className: '',
    html: `<div class="tech${live ? ' live' : ''}">${initiale(nume).replace(/[<>&]/g, '')}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });

export const esteLive = (ts) => !!ts && Date.now() - new Date(ts).getTime() < 5 * 60000;

// Hartă Leaflet + OpenStreetMap. jobs: lucrări cu lat/lng; techs: poziții live; pinPos: marker mutabil (formular)
export default function MapView({ jobs = [], techs = [], onPick, pinPos, onMapClick, height = 520, center = [46.77, 23.59] }) {
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const pinLayer = useRef(null);
  const fitted = useRef(false);
  const clickRef = useRef(onMapClick);
  clickRef.current = onMapClick;

  useEffect(() => {
    const m = L.map(el.current).setView(center, 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', maxZoom: 19 }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    pinLayer.current = L.layerGroup().addTo(m);
    m.on('click', (e) => clickRef.current && clickRef.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
    map.current = m;
    const t = setTimeout(() => m.invalidateSize(), 200);
    return () => {
      clearTimeout(t);
      m.remove();
    };
  }, []);

  useEffect(() => {
    if (!layer.current) return;
    layer.current.clearLayers();
    const pts = [];
    jobs.forEach((j) => {
      if (j.lat == null || j.lng == null) return;
      const c = (STATUS[j.status] || STATUS.programata).color;
      const mk = L.marker([j.lat, j.lng], { icon: pin(c, isLate(j)) }).addTo(layer.current);
      mk.bindTooltip(`${j.clients?.nume || ''} — ${(STATUS[j.status] || {}).label || j.status}`);
      mk.on('click', () => onPick && onPick(j));
      pts.push([j.lat, j.lng]);
    });
    techs.forEach((t) => {
      const mk = L.marker([t.lat, t.lng], { icon: techPin(t.nume, esteLive(t.ts)), zIndexOffset: 1000 }).addTo(layer.current);
      mk.bindTooltip(`${t.nume} • ${t.ts ? new Date(t.ts).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}`);
      pts.push([t.lat, t.lng]);
    });
    if (!fitted.current && pts.length > 0 && !pinPos) {
      map.current.fitBounds(pts, { padding: [40, 40], maxZoom: 15 });
      fitted.current = true;
    }
  }, [jobs, techs]);

  useEffect(() => {
    if (!pinLayer.current) return;
    pinLayer.current.clearLayers();
    if (pinPos && pinPos.lat != null) {
      L.marker([pinPos.lat, pinPos.lng], { icon: pin('#E5484D') }).addTo(pinLayer.current);
      map.current.setView([pinPos.lat, pinPos.lng], Math.max(map.current.getZoom(), 15), { animate: false });
    }
  }, [pinPos?.lat, pinPos?.lng]);

  return <div ref={el} style={{ height, width: '100%', borderRadius: 14, overflow: 'hidden', border: '1px solid var(--line)' }} />;
}
