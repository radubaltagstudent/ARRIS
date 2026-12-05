// Locația în fundal: un serviciu Android cu notificare permanentă. Merge cu ecranul stins.
// Punctele se salvează local (SQLite) și se trimit când există semnal.
import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import { run, kvGet, kvSet, get } from './db';
import { uuid } from './util';
import { flushLocations } from './sync';
import { TEXTE } from './texte';
import { LOCATION_INTERVAL_MS } from './config';

export const LOCATION_TASK = 'filltrack-location';

// IMPORTANT: se definește la nivel de modul, deci rulează și când aplicația e în fundal
TaskManager.defineTask(LOCATION_TASK, async ({ data, error }) => {
  if (error) return;
  const jobId = await kvGet('active_job');
  if (!jobId) return;
  const locations = (data && data.locations) || [];
  for (const l of locations) {
    await run(
      'INSERT OR IGNORE INTO locations (id, job_id, lat, lng, accuracy, created_at, synced) VALUES (?,?,?,?,?,?,0)',
      [uuid(), jobId, l.coords.latitude, l.coords.longitude, l.coords.accuracy ?? null, new Date(l.timestamp).toISOString()]
    );
  }
  try {
    await flushLocations();
  } catch (e) {
    // fără semnal: punctele rămân în telefon și se trimit mai târziu
  }
});

export async function askLocationPermissions() {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') return { fg: false, bg: false };
  const bg = await Location.requestBackgroundPermissionsAsync();
  return { fg: true, bg: bg.status === 'granted' };
}

export async function startTracking(jobId) {
  await kvSet('active_job', jobId);
  const started = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).catch(() => false);
  if (started) return true;
  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.High,
    timeInterval: LOCATION_INTERVAL_MS,
    distanceInterval: 0,
    showsBackgroundLocationIndicator: true,
    pausesUpdatesAutomatically: false,
    foregroundService: {
      notificationTitle: 'FillTrack',
      notificationBody: TEXTE.notificare_permanenta,
      notificationColor: '#60A5FA',
    },
  });
  return true;
}

export async function stopTracking(jobId) {
  const active = await kvGet('active_job');
  if (jobId && active && active !== jobId) return; // alt job a preluat urmărirea
  await kvSet('active_job', null);
  const started = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).catch(() => false);
  if (started) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
}

export async function isTracking() {
  return Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).catch(() => false);
}

// la pornirea aplicației: dacă există o lucrare „în lucru” și urmărirea s-a oprit (închidere forțată, repornire), o repornim
export async function ensureTracking() {
  try {
    const job = await get("SELECT id FROM jobs WHERE status = 'in_lucru' ORDER BY started_at DESC LIMIT 1");
    if (!job) {
      await stopTracking();
      return;
    }
    const perm = await Location.getBackgroundPermissionsAsync();
    if (perm.status !== 'granted') return;
    await startTracking(job.id);
  } catch (e) {
    // fără permisiuni: ecranul lucrării va cere din nou
  }
}
