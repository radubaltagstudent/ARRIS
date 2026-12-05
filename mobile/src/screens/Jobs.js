import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { all } from '../db';
import { onDataChanged, syncAll, state as syncState } from '../sync';
import SyncBar from './SyncBar';
import { Card, Chip, H, Small, Link, TS } from '../ui';
import { C, R, STATUS, TIP } from '../theme';
import { fmtTime, fmtDateTime } from '../util';

const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// „de 25 min” / „de 1 h 20 min”, de la pornirea lucrării
function durata(start) {
  if (!start) return '';
  const min = Math.max(0, Math.floor((Date.now() - new Date(start).getTime()) / 60000));
  const h = Math.floor(min / 60);
  return h > 0 ? `de ${h} h ${min % 60} min` : `de ${min} min`;
}

function navigheaza(j) {
  const url = `geo:${j.lat},${j.lng}?q=${j.lat},${j.lng}(${encodeURIComponent(j.client_nume || 'Lucrare')})`;
  Linking.openURL(url).catch(() =>
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${j.lat},${j.lng}`).catch(() =>
      Alert.alert('Nu pot deschide harta', 'Instalează Google Maps sau copiază adresa: ' + j.adresa)
    )
  );
}

// Buton mic, doar iconiță, pentru cardul „În lucru”
const IconBtn = ({ icon, label, onPress }) => (
  <TouchableOpacity
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
    activeOpacity={0.7}
    style={{ width: 44, height: 44, borderRadius: R.md, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}
  >
    <Ionicons name={icon} size={20} color={C.text} />
  </TouchableOpacity>
);

export default function Jobs({ me, nav, onLogout }) {
  const [jobs, setJobs] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [pasiTip, setPasiTip] = useState({});
  const [, setTick] = useState(0);

  const load = useCallback(async () => {
    setJobs(await all("SELECT * FROM jobs ORDER BY CASE status WHEN 'in_lucru' THEN 0 WHEN 'programata' THEN 1 ELSE 2 END, programat_la"));
    const t = await all('SELECT tip_lucrare, COUNT(*) AS n FROM templates GROUP BY tip_lucrare');
    setPasiTip(Object.fromEntries(t.map((r) => [r.tip_lucrare, r.n])));
  }, []);
  useEffect(() => {
    load();
    return onDataChanged(load);
  }, [load]);
  // durata „de X min” se actualizează în fiecare minut
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);

  async function refresh() {
    setRefreshing(true);
    await syncAll();
    await load();
    setRefreshing(false);
  }

  function iesire() {
    if (syncState.pending > 0) {
      Alert.alert('Date netrimise', 'Ai date care nu s-au trimis încă. Ieși doar după ce apare „Conectat” fără „de trimis”.');
      return;
    }
    onLogout();
  }

  const now = new Date();
  const card = (j) => {
    const prog = j.programat_la ? new Date(j.programat_la) : null;
    const intarziata = j.status === 'programata' && prog && prog.getTime() < Date.now() - 15 * 60000;
    const st = STATUS[j.status] || STATUS.programata;
    return (
      <TouchableOpacity key={j.id} onPress={() => nav.go('job', { id: j.id })} activeOpacity={0.85}>
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={[TS.titleSm, { flex: 1, paddingRight: 10 }]}>{j.client_nume}</Text>
            <Text style={[TS.titleSm, { fontSize: 15, color: intarziata ? C.danger : C.text }]}>
              {prog ? (sameDay(prog, now) ? fmtTime(j.programat_la) : fmtDateTime(j.programat_la)) : ''}
            </Text>
          </View>
          <Text style={[TS.body, { marginVertical: 4 }]}>{j.descriere}</Text>
          <Small>{j.adresa}</Small>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
            <Chip text={st.label} color={st.color} filled />
            <Chip text={TIP[j.tip_lucrare] || j.tip_lucrare} color={C.muted} />
            {intarziata ? <Chip text="Întârziată" color={C.danger} /> : null}
            {j.in_afara_zonei ? <Chip text="În afara zonei" color={C.danger} dot /> : null}
            {!j.necesita_factura ? <Chip text="Fără factură" color={C.muted} /> : null}
            {j.dirty || j.lines_dirty ? <Chip text="De trimis" color={C.info} dot /> : null}
          </View>
        </Card>
      </TouchableOpacity>
    );
  };

  // Cardul lucrării în curs: cât durează, cât s-a făcut, și acțiunile de teren la îndemână
  const cardActiv = (j) => {
    let cl = [];
    try { cl = JSON.parse(j.checklist || '[]'); } catch (e) { cl = []; }
    const total = cl.length || pasiTip[j.tip_lucrare] || 0;
    const facuti = cl.filter((c) => c.facut).length;
    const prog = j.programat_la ? new Date(j.programat_la) : null;
    return (
      <View key={j.id} style={{ backgroundColor: '#1B2330', borderRadius: R.xl, borderWidth: 1.5, borderColor: C.accent, padding: 14, marginBottom: 12 }}>
        <TouchableOpacity onPress={() => nav.go('job', { id: j.id })} activeOpacity={0.85}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent, marginRight: 8 }} />
            <Text style={[TS.chip, { color: C.accent }]}>În lucru{j.started_at ? ' · ' + durata(j.started_at) : ''}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={[TS.titleSm, { flex: 1, paddingRight: 10 }]}>{j.client_nume}</Text>
            <Text style={[TS.small, { color: C.muted }]}>{prog ? (sameDay(prog, now) ? fmtTime(j.programat_la) : fmtDateTime(j.programat_la)) : ''}</Text>
          </View>
          <Small style={{ marginTop: 2 }}>{j.adresa}</Small>
          {total > 0 ? (
            <View style={{ marginTop: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                <Small>Pași făcuți</Small>
                <Text style={[TS.chip, { color: C.text }]}>{facuti} din {total}</Text>
              </View>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' }}>
                <View style={{ width: `${Math.round((facuti / total) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: C.accent }} />
              </View>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
            <Chip text={TIP[j.tip_lucrare] || j.tip_lucrare} color={C.muted} />
            {j.in_afara_zonei ? <Chip text="În afara zonei" color={C.danger} dot /> : null}
            {!j.necesita_factura ? <Chip text="Fără factură" color={C.muted} /> : null}
            {j.dirty || j.lines_dirty ? <Chip text="De trimis" color={C.info} dot /> : null}
          </View>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
          {j.lat != null && j.lng != null ? <IconBtn icon="navigate-outline" label="Navighează la adresă" onPress={() => navigheaza(j)} /> : null}
          {j.client_telefon ? <IconBtn icon="call-outline" label="Sună clientul" onPress={() => Linking.openURL('tel:' + String(j.client_telefon).replace(/\s/g, ''))} /> : null}
          <TouchableOpacity
            onPress={() => nav.go('job', { id: j.id })}
            accessibilityRole="button"
            activeOpacity={0.85}
            style={{ flex: 1, height: 44, borderRadius: R.md, backgroundColor: C.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={[TS.button, { fontSize: 16, color: C.onAccent }]}>Continuă</Text>
            <Ionicons name="arrow-forward" size={18} color={C.onAccent} style={{ marginLeft: 6 }} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const active = jobs.filter((j) => j.status === 'in_lucru');
  const todo = jobs.filter((j) => j.status === 'programata');
  const done = jobs.filter((j) => j.status === 'semnata');

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.accent} colors={[C.accent]} progressBackgroundColor={C.surface} />}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <View>
          <Small>Salut,</Small>
          <Text style={TS.titleLg}>{me.nume}</Text>
        </View>
        <Link title="Deconectare" muted icon="log-out-outline" onPress={iesire} />
      </View>
      <SyncBar />
      {active.length > 0 && <H>În lucru</H>}
      {active.map(cardActiv)}
      <H>Programate</H>
      {todo.length === 0 ? <Small style={{ marginBottom: 12 }}>Nu ai lucrări programate. Trage în jos pentru a actualiza.</Small> : todo.map(card)}
      {done.length > 0 && <H style={{ marginTop: 8 }}>Semnate (în așteptarea patronului)</H>}
      {done.map(card)}
    </ScrollView>
  );
}
