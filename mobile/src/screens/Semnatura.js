import React, { useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, PanResponder, Dimensions, Alert } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { run } from '../db';
import { localChanged } from '../sync';
import { stopTracking } from '../tracking';
import { Btn, H, P, Small, BackLink, TS } from '../ui';
import { C, R } from '../theme';
import { TEXTE } from '../texte';

const W = Math.round(Dimensions.get('window').width - 32);
const HGT = 240;

const toPath = (strokes) =>
  strokes
    .map((s) => (s.length === 1 ? `M${s[0][0]} ${s[0][1]} L${s[0][0] + 0.1} ${s[0][1]}` : 'M' + s.map((p) => p.join(' ')).join(' L')))
    .join(' ');

export default function Semnatura({ id, nav }) {
  const strokes = useRef([]);
  const [, setTick] = useState(0);
  const [scroll, setScroll] = useState(true);
  const [saving, setSaving] = useState(false);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        setScroll(false);
        const { locationX: x, locationY: y } = e.nativeEvent;
        strokes.current = [...strokes.current, [[Math.round(x * 10) / 10, Math.round(y * 10) / 10]]];
        setTick((t) => t + 1);
      },
      onPanResponderMove: (e) => {
        const { locationX: x, locationY: y } = e.nativeEvent;
        const cur = strokes.current[strokes.current.length - 1];
        if (cur) cur.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
        setTick((t) => t + 1);
      },
      onPanResponderRelease: () => setScroll(true),
      onPanResponderTerminate: () => setScroll(true),
    })
  ).current;

  const d = toPath(strokes.current);

  async function confirma() {
    if (strokes.current.length === 0) {
      Alert.alert('Semnătura lipsește', 'Clientul trebuie să semneze cu degetul pe ecran.');
      return;
    }
    setSaving(true);
    try {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${HGT}"><path d="${d}" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      const acum = new Date().toISOString();
      await run('INSERT INTO signatures (job_id, svg, semnat_la, synced) VALUES (?,?,?,0) ON CONFLICT(job_id) DO UPDATE SET svg = excluded.svg, semnat_la = excluded.semnat_la, synced = 0', [id, svg, acum]);
      await run("UPDATE jobs SET status = 'semnata', finished_at = ?, dirty = 1 WHERE id = ?", [acum, id]);
      try { await stopTracking(id); } catch (e) { /* oprirea locației nu blochează semnarea */ }
      await localChanged();
      nav.back();
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView scrollEnabled={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
      <BackLink title="Înapoi" onPress={nav.back} />
      <H>Semnătura clientului</H>
      <P style={{ marginBottom: 14, color: C.muted }}>{TEXTE.semnatura}</P>
      <View {...pan.panHandlers} style={{ width: W, height: HGT, backgroundColor: '#FAFAFA', borderWidth: 2, borderColor: C.accent, borderRadius: R.xl, marginBottom: 12, overflow: 'hidden' }}>
        <Svg width={W} height={HGT} pointerEvents="none">
          <Path d={d} fill="none" stroke="#111" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        {strokes.current.length === 0 && (
          <Text pointerEvents="none" style={[TS.body, { position: 'absolute', alignSelf: 'center', top: HGT / 2 - 11, color: '#71717A' }]}>Semnează aici</Text>
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Btn title="Șterge" kind="ghost" onPress={() => { strokes.current = []; setTick((t) => t + 1); }} /></View>
        <View style={{ flex: 1 }}><Btn title="Confirmă" onPress={confirma} loading={saving} /></View>
      </View>
      <Small style={{ marginTop: 8 }}>{TEXTE.gdpr}</Small>
    </ScrollView>
  );
}
