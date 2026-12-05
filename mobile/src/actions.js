// Acțiuni folosite din mai multe ecrane (lista și detaliul lucrării).
import { Linking, Alert } from 'react-native';

export function navigheaza(job) {
  if (job.lat == null || job.lng == null) {
    Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(job.adresa || '')).catch(() =>
      Alert.alert('Nu pot deschide harta', 'Adresa: ' + job.adresa)
    );
    return;
  }
  const url = `geo:${job.lat},${job.lng}?q=${job.lat},${job.lng}(${encodeURIComponent(job.client_nume || 'Lucrare')})`;
  Linking.openURL(url).catch(() =>
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${job.lat},${job.lng}`).catch(() =>
      Alert.alert('Nu pot deschide harta', 'Instalează Google Maps sau copiază adresa: ' + job.adresa)
    )
  );
}

export function suna(telefon) {
  Linking.openURL('tel:' + String(telefon).replace(/\s/g, '')).catch(() => Alert.alert('Nu pot suna', telefon));
}
