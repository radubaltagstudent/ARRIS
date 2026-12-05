import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Alert, Linking, TextInput, Modal } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { all, get, run, kvGet, kvSet } from '../db';
import { onDataChanged, localChanged, state as syncState } from '../sync';
import { askLocationPermissions, startTracking, isTracking } from '../tracking';
import SyncBar from './SyncBar';
import { Ionicons } from '@expo/vector-icons';
import { Btn, Card, Chip, H, P, Small, BackLink, Link, Notice, Area, TS } from '../ui';
import { C, R, STATUS, TIP } from '../theme';
import { uuid, haversine, fmtDateTime, money, linesTotal } from '../util';
import { TEXTE } from '../texte';
import { GEOFENCE_M, MAX_START_M } from '../config';
import { navigheaza } from '../actions';

export default function Job({ id, nav }) {
  const [job, setJob] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [lines, setLines] = useState([]);
  const [checklist, setChecklist] = useState([]);
  const [tracking, setTracking] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [obs, setObs] = useState('');
  const [pendingJob, setPendingJob] = useState(0);

  const load = useCallback(async () => {
    const j = await get('SELECT * FROM jobs WHERE id = ?', [id]);
    if (!j) return;
    setJob(j);
    setObs(j.observatii || '');
    setPhotos(await all('SELECT * FROM photos WHERE job_id = ? ORDER BY created_at', [id]));
    setLines(await all('SELECT * FROM job_lines WHERE job_id = ?', [id]));
    let cl = [];
    try { cl = JSON.parse(j.checklist || '[]'); } catch (e) { cl = []; }
    if (cl.length === 0) {
      const tpl = await all('SELECT nr, pas FROM templates WHERE tip_lucrare = ? ORDER BY nr', [j.tip_lucrare]);
      cl = tpl.map((t) => ({ nr: t.nr, pas: t.pas, facut: false }));
      if (cl.length > 0 && !j.dirty) await run('UPDATE jobs SET checklist = ? WHERE id = ?', [JSON.stringify(cl), id]);
    }
    setChecklist(cl);
    setTracking(await isTracking());
    const p1 = (await get('SELECT COUNT(*) AS n FROM photos WHERE job_id = ? AND uploaded = 0', [id]))?.n || 0;
    const p2 = (await get('SELECT COUNT(*) AS n FROM signatures WHERE job_id = ? AND synced = 0', [id]))?.n || 0;
    setPendingJob(p1 + p2 + (j.dirty ? 1 : 0) + (j.lines_dirty ? 1 : 0));
  }, [id]);

  useEffect(() => {
    load();
    return onDataChanged(load);
  }, [load]);

  if (!job) return <Text style={[TS.small, { padding: 20 }]}>Se încarcă…</Text>;

  const st = STATUS[job.status] || STATUS.programata;
  const lucru = job.status === 'in_lucru';
  const restPasi = checklist.filter((c) => !c.facut).length;
  const total = linesTotal(lines);

  function navigheaza() {
    const url = `geo:${job.lat},${job.lng}?q=${job.lat},${job.lng}(${encodeURIComponent(job.client_nume || 'Lucrare')})`;
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${job.lat},${job.lng}`).catch(() =>
        Alert.alert('Nu pot deschide harta', 'Instalează Google Maps sau copiază adresa: ' + job.adresa)
      )
    );
  }

  async function amAjuns() {
    const c = await kvGet('consent');
    if (!c) {
      setConsent(true);
      return;
    }
    await executaAjuns();
  }

  async function executaAjuns() {
    setBusy(true);
    try {
      let perms = { fg: false, bg: false };
      try { perms = await askLocationPermissions(); } catch (e) { /* continuăm fără locație */ }
      let pos = null;
      if (perms.fg) {
        try {
          pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        } catch (e) {
          try { pos = await Location.getLastKnownPositionAsync(); } catch (e2) { /* fără poziție */ }
        }
      }
      let dist = null, afara = 0, alat = null, alng = null;
      const areAdresa = job.lat != null && job.lng != null;
      // fără locație nu putem verifica unde ești: lucrarea nu pornește
      if (areAdresa && !pos) {
        Alert.alert(
          'Nu îți găsesc locația',
          'Ca să pornești lucrarea, aplicația trebuie să verifice că ești la adresă. Pornește locația (GPS), permite accesul și încearcă din nou, de preferat afară.',
          [{ text: 'Deschide setările', onPress: () => Linking.openSettings() }, { text: 'Închide' }]
        );
        return;
      }
      if (pos) {
        alat = pos.coords.latitude;
        alng = pos.coords.longitude;
        if (areAdresa) {
          dist = haversine(alat, alng, job.lat, job.lng);
          // scădem din distanță precizia GPS (maxim 100 m), ca să nu blocăm un tehnician care e de fapt la adresă
          const efectiva = Math.max(0, dist - Math.min(pos.coords.accuracy || 0, 100));
          if (efectiva > MAX_START_M) {
            Alert.alert(
              'Ești prea departe de adresă',
              `Ești la aproximativ ${dist} m de adresă. Poți porni lucrarea doar la maximum ${MAX_START_M} m. Apropie-te și apasă din nou „Am ajuns”.`,
              [{ text: 'Navighează', onPress: () => navigheaza(job) }, { text: 'Închide' }]
            );
            return;
          }
          afara = dist > GEOFENCE_M ? 1 : 0;
        }
        await run('INSERT INTO locations (id, job_id, lat, lng, accuracy, created_at, synced) VALUES (?,?,?,?,?,?,0)', [
          uuid(), id, alat, alng, pos.coords.accuracy ?? null, new Date().toISOString(),
        ]);
      }
      await run(
        "UPDATE jobs SET status = 'in_lucru', started_at = ?, arrival_lat = ?, arrival_lng = ?, arrival_dist_m = ?, in_afara_zonei = ?, dirty = 1 WHERE id = ?",
        [new Date().toISOString(), alat, alng, dist, afara, id]
      );
      await kvSet('active_job', id);
      if (perms.fg) {
        try {
          if (perms.bg) await startTracking(id);
          else throw new Error('fundal');
        } catch (e) {
          Alert.alert(
            'Locația nu merge cu ecranul stins',
            'Ca locația să se partajeze și cu ecranul stins, setează permisiunea Locație pe „Permite tot timpul”.',
            [{ text: 'Deschide setările', onPress: () => Linking.openSettings() }, { text: 'Mai târziu' }]
          );
        }
      }
      await localChanged();
      if (afara) Alert.alert('Aproape de adresă, dar nu chiar', `Ești la ${dist} m de adresă. Lucrarea a fost pornită, dar patronul va vedea acest avertisment.`);
    } finally {
      setBusy(false);
    }
  }

  async function pornesteLocatia() {
    try {
      const p = await askLocationPermissions();
      if (!p.fg || !p.bg) {
        Alert.alert('Permisiune lipsă', 'Setează Locația pe „Permite tot timpul”.', [{ text: 'Setări', onPress: () => Linking.openSettings() }, { text: 'Închide' }]);
        return;
      }
      await startTracking(id);
      setTracking(true);
    } catch (e) {
      Alert.alert('Nu am putut porni locația', String(e?.message || e));
    }
  }

  async function poza(tip) {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Camera', 'Permite accesul la cameră din setările telefonului.');
      return;
    }
    const r = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    if (r.canceled || !r.assets?.length) return;
    await run('INSERT INTO photos (id, job_id, tip, uri, uploaded, created_at) VALUES (?,?,?,?,0,?)', [
      uuid(), id, tip, r.assets[0].uri, new Date().toISOString(),
    ]);
    await localChanged();
  }

  async function reincearca(p) {
    if (p.uploaded !== 2) return;
    await run('UPDATE photos SET uploaded = 0, attempts = 0, error = NULL WHERE id = ?', [p.id]);
    await localChanged();
  }

  async function bifeaza(nr) {
    const nou = checklist.map((c) => (c.nr === nr ? { ...c, facut: !c.facut } : c));
    setChecklist(nou);
    await run('UPDATE jobs SET checklist = ?, dirty = 1 WHERE id = ?', [JSON.stringify(nou), id]);
    await localChanged();
  }

  async function salveazaObs() {
    if ((job.observatii || '') === obs) return;
    await run('UPDATE jobs SET observatii = ?, dirty = 1 WHERE id = ?', [obs, id]);
    await localChanged();
  }

  const sectiune = (nr, titlu) => (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 14, marginBottom: 10 }}>
      <Text style={[TS.titleMd, { color: C.accent, marginRight: 8 }]}>{nr}</Text>
      <Text style={TS.titleMd}>{titlu}</Text>
    </View>
  );
  const miniaturi = (tip) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
      {photos.filter((p) => p.tip === tip).map((p) => (
        <TouchableOpacity key={p.id} style={{ marginRight: 6, marginBottom: 6 }} onPress={() => (p.uploaded === 2 ? reincearca(p) : p.uploaded !== 1 ? Alert.alert('Poza nu s-a trimis încă', p.error ? p.error : 'Se trimite când ai internet.') : null)}>
          <Image source={{ uri: p.uri }} style={{ width: 84, height: 84, borderRadius: R.sm, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line }} />
          <Text style={[TS.micro, { color: p.uploaded === 1 ? C.ok : p.uploaded === 2 ? C.danger : C.muted, textAlign: 'center', marginTop: 2 }]}>
            {p.uploaded === 1 ? 'trimisă' : p.uploaded === 2 ? 'eșuată (apasă)' : p.error ? 'se reîncearcă (apasă)' : 'în telefon'}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <BackLink title="Lucrările mele" onPress={nav.back} />
      <SyncBar />
      <Card>
        <Text style={TS.titleLg}>{job.client_nume}</Text>
        <P style={{ marginTop: 4 }}>{job.descriere}</P>
        <Small>{job.adresa}</Small>
        {job.client_telefon ? (
          <Link title={job.client_telefon} icon="call-outline" onPress={() => Linking.openURL('tel:' + job.client_telefon.replace(/\s/g, ''))} style={{ marginTop: 6, alignSelf: 'flex-start' }} />
        ) : null}
        <Small style={{ marginTop: 4 }}>Programat: {fmtDateTime(job.programat_la)}</Small>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
          <Chip text={st.label} color={st.color} filled />
          <Chip text={TIP[job.tip_lucrare] || job.tip_lucrare} color={C.muted} />
          {job.in_afara_zonei ? <Chip text={`În afara zonei (${job.arrival_dist_m} m)`} color={C.danger} dot /> : null}
          {!job.necesita_factura ? <Chip text="Fără factură" color={C.muted} /> : null}
        </View>
      </Card>

      <Btn title="Navighează la adresă" kind="ghost" icon="navigate-outline" onPress={navigheaza} />

      {job.status === 'programata' && <Btn title="Am ajuns" kind="accent" icon="location-outline" onPress={amAjuns} loading={busy} />}

      {lucru && (
        <>
          {tracking ? (
            <Notice kind="ok" title="Locația se partajează cu patronul" text="Doar cât lucrarea e activă." />
          ) : (
            <Notice kind="warn" title="Locația nu se partajează acum" text="Pornește locația ca patronul să vadă unde ești.">
              <Btn title="Pornește locația" kind="accent" onPress={pornesteLocatia} style={{ marginBottom: 0 }} />
            </Notice>
          )}

          {sectiune('1', 'Poze înainte')}
          {miniaturi('inainte')}
          <Btn title="Fă o poză înainte" kind="ghost" icon="camera-outline" onPress={() => poza('inainte')} />

          {sectiune('2', `Pași de făcut (${checklist.length - restPasi}/${checklist.length})`)}
          <Card style={{ paddingVertical: 4 }}>
            {checklist.length === 0 && <Small style={{ paddingVertical: 10 }}>Nu există checklist pentru acest tip de lucrare.</Small>}
            {checklist.map((c, i) => (
              <TouchableOpacity
                key={c.nr}
                onPress={() => bifeaza(c.nr)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: !!c.facut }}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: i < checklist.length - 1 ? 1 : 0, borderBottomColor: C.line }}
              >
                <View style={{ width: 28, height: 28, borderRadius: R.sm, borderWidth: 2, borderColor: c.facut ? C.ok : C.muted, backgroundColor: c.facut ? C.ok : 'transparent', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                  {c.facut ? <Ionicons name="checkmark" size={18} color={C.onSignal} /> : null}
                </View>
                <Text style={[TS.body, { flex: 1, fontSize: 16, color: c.facut ? C.muted : C.text, textDecorationLine: c.facut ? 'line-through' : 'none' }]}>{c.pas}</Text>
              </TouchableOpacity>
            ))}
          </Card>

          {sectiune('3', 'Ce ai lucrat')}
          <Card>
            <Small>{lines.length === 0 ? 'Niciun articol încă.' : `${lines.length} articole • ${money(total)} cu TVA`}</Small>
          </Card>
          <Btn title="Dictează și verifică devizul" icon="mic-outline" onPress={() => nav.go('deviz', { id })} />

          {sectiune('4', 'Poze după')}
          {miniaturi('dupa')}
          <Btn title="Fă o poză după" kind="ghost" icon="camera-outline" onPress={() => poza('dupa')} />

          {sectiune('5', 'Observații')}
          <Area value={obs} onChangeText={setObs} onBlur={salveazaObs} placeholder="Notițe pentru patron (opțional)" />

          {sectiune('6', 'Semnătura clientului')}
          {restPasi > 0 && <Small style={{ marginBottom: 8, color: C.warn }}>Mai ai {restPasi} pași nebifați. Bifează-i ca să poți cere semnătura.</Small>}
          <Btn title="Semnătura clientului" onPress={async () => { await salveazaObs(); nav.go('semnatura', { id }); }} disabled={restPasi > 0} />
        </>
      )}

      {job.status === 'semnata' && (
        <>
          <Notice kind="ok" title="Lucrare semnată" text={`Patronul o verifică. ${job.necesita_factura ? 'Va aproba devizul.' : 'Se închide fără factură.'}`}>
            <Small style={{ color: pendingJob > 0 ? C.warn : C.ok }}>
              {pendingJob > 0 ? (syncState.online ? 'Se trimit datele…' : TEXTE.fara_semnal) : TEXTE.trimis_cu_succes}
            </Small>
          </Notice>
          {miniaturi('inainte')}
          {miniaturi('dupa')}
          <Small>{lines.length} articole • {money(total)} cu TVA</Small>
        </>
      )}

      <Modal visible={consent} transparent animationType="fade" onRequestClose={() => setConsent(false)}>
        <View style={{ flex: 1, backgroundColor: C.scrim, justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R.xxl, padding: 20 }}>
            <H>Partajarea locației</H>
            <P style={{ marginBottom: 14 }}>{TEXTE.consimtamant_locatie}</P>
            <Small style={{ marginBottom: 14 }}>{TEXTE.gdpr}</Small>
            <Btn title="Sunt de acord" onPress={async () => { await kvSet('consent', '1'); setConsent(false); await executaAjuns(); }} />
            <Btn title="Anulează" kind="ghost" onPress={() => setConsent(false)} style={{ marginBottom: 0 }} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
