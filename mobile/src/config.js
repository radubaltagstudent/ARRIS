// ======================================================================
// CONFIGURARE — se editează DOAR aici (valori PUBLICE, fără secrete)
// Dacă P2 creează un proiect Supabase nou, înlocuiește cele două valori
// de mai jos cu Project URL și cheia „publishable / anon” noi.
// ======================================================================
export const SUPABASE_URL = 'https://pvndmastclaxegphiesf.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_RCdGLZkOfM6o1-aRBI06mA_4uXvC6s9';

export const APP_NAME = 'FillTrack';
export const SLOGAN = 'De la lucrare la bani, în aceeași zi';

// peste această distanță față de adresă, „Am ajuns” se marchează „în afara zonei” (avertisment pentru patron)
export const GEOFENCE_M = 150;
// peste această distanță (din care se scade precizia GPS, maxim 100 m) lucrarea NU poate fi pornită
export const MAX_START_M = 200;

// la ce interval se trimite locația cât lucrarea e activă (milisecunde)
export const LOCATION_INTERVAL_MS = 20000;
