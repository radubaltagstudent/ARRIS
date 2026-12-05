import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { subscribe, syncAll, retryFailedPhotos } from '../sync';
import { C, R } from '../theme';
import { TS, Link } from '../ui';
import { fmtTime } from '../util';
import { TEXTE } from '../texte';

export default function SyncBar() {
  const [s, setS] = useState({});
  useEffect(() => subscribe(setS), []);
  const offline = !s.online;
  const dot = offline ? C.warn : s.pending > 0 || s.syncing ? C.info : C.ok;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R.md, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 12 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot, marginRight: 10 }} />
      <View style={{ flex: 1, paddingRight: 8 }}>
        <Text style={[TS.titleSm, { fontSize: 15 }]}>
          {offline ? 'Fără semnal' : s.syncing ? 'Se sincronizează…' : 'Conectat'}
          {s.pending > 0 ? `  ·  ${s.pending} de trimis` : ''}
        </Text>
        {offline && s.pending > 0 ? <Text style={[TS.small, { fontSize: 12 }]}>{TEXTE.fara_semnal}</Text> : null}
        {!offline && s.pending === 0 && s.lastSync ? (
          <Text style={[TS.small, { fontSize: 12 }]}>{TEXTE.trimis_cu_succes} ({fmtTime(s.lastSync)})</Text>
        ) : null}
        {s.pendingLocations > 0 ? <Text style={[TS.small, { fontSize: 12 }]}>{s.pendingLocations} puncte de locație în așteptare</Text> : null}
        {s.failedPhotos > 0 ? (
          <TouchableOpacity onPress={retryFailedPhotos}>
            <Text style={[TS.small, { fontSize: 12, color: C.danger, fontWeight: '700' }]}>{s.failedPhotos} poze nu s-au putut trimite. Apasă pentru a reîncerca.</Text>
          </TouchableOpacity>
        ) : null}
        {s.lastPhotoError ? <Text style={[TS.small, { fontSize: 11, color: C.danger }]}>Eroare poze: {s.lastPhotoError}</Text> : null}
        {s.aiPending > 0 ? <Text style={[TS.small, { fontSize: 12 }]}>{s.aiPending} devize așteaptă AI-ul (se completează automat cu internet)</Text> : null}
        {s.lastError && !offline ? <Text style={[TS.small, { fontSize: 12, color: C.danger }]}>{s.lastError}</Text> : null}
      </View>
      <Link title="Sincronizează" onPress={syncAll} disabled={offline || s.syncing} />
    </View>
  );
}
