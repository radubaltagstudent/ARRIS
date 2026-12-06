import React, { useRef, useState } from 'react';
import { View, Text, Modal, ScrollView, Image, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Btn, Small, P, Area, Notice, TS } from '../ui';
import { C, R } from '../theme';
import Deviz from './Deviz';
import Semnatura from './Semnatura';

// Dictarea vocală: modul nativ (merge în APK, nu în Expo Go)
let SR = null;
try {
  SR = require('expo-speech-recognition');
} catch (e) {
  SR = null;
}
const useSREvent = SR ? SR.useSpeechRecognitionEvent : () => {};

const PASI = ['Înainte', 'Ce ai făcut', 'După', 'Deviz', 'Semnătură'];

// Wizard pop-up în 3 pași: poză înainte → ce ai făcut (scris / dictat) → poză după → deviz generat cu AI
export default function Wizard({ id, nav, photos, poza, textInitial, online, onSave, onClose }) {
  // reia de unde a rămas: fără poză înainte → 1, fără text → 2, fără poză după → 3, altfel devizul
  const start = !photos.some((p) => p.tip === 'inainte') ? 0 : (textInitial || '').trim().length < 3 ? 1 : !photos.some((p) => p.tip === 'dupa') ? 2 : 3;
  const [pas, setPas] = useState(start);
  const genText = useRef(null); // textul pentru care s-a generat ultima dată devizul
  const [text, setText] = useState(textInitial || '');
  const [listening, setListening] = useState(false);
  const [err, setErr] = useState('');
  const base = useRef('');

  useSREvent('start', () => setListening(true));
  useSREvent('end', () => setListening(false));
  useSREvent('result', (ev) => {
    const t = ev?.results?.[0]?.transcript;
    if (t) setText((base.current ? base.current + ' ' : '') + t);
  });
  useSREvent('error', (ev) => {
    setListening(false);
    setErr('Dictarea nu a mers (' + (ev?.message || ev?.error || 'eroare') + '). Scrie textul sau folosește microfonul de pe tastatura telefonului.');
  });

  const inainte = photos.filter((p) => p.tip === 'inainte');
  const dupa = photos.filter((p) => p.tip === 'dupa');
  const textOk = text.trim().length >= 3;

  async function porneste() {
    setErr('');
    const m = SR && SR.ExpoSpeechRecognitionModule;
    if (!m) {
      setErr('Dictarea în aplicație nu e disponibilă pe această versiune. Scrie textul sau folosește microfonul de pe tastatura telefonului.');
      return;
    }
    try {
      const perm = await m.requestPermissionsAsync();
      if (!perm.granted) {
        setErr('Permite accesul la microfon din setările telefonului.');
        return;
      }
      base.current = text.trim();
      m.start({ lang: 'ro-RO', interimResults: true, continuous: true, requiresOnDeviceRecognition: !online });
    } catch (e) {
      setErr('Nu am putut porni dictarea: ' + (e?.message || e));
    }
  }
  function opreste() {
    try { SR.ExpoSpeechRecognitionModule.stop(); } catch (e) { /* nimic */ }
  }

  async function inapoi() {
    if (listening) opreste();
    if (pas === 0) { await onSave(text); onClose(); } else setPas(pas - 1);
  }
  async function inainteaza() {
    if (listening) opreste();
    if (pas === 0 && inainte.length === 0) {
      Alert.alert('Nicio poză înainte', 'Fă măcar o poză cu starea de la început, ca patronul să vadă diferența.');
      return;
    }
    if (pas === 1) {
      if (!textOk) { setErr('Scrie sau dictează ce ai făcut (minim câteva cuvinte).'); return; }
      await onSave(text);
    }
    if (pas === 2 && dupa.length === 0) {
      Alert.alert('Nicio poză după', 'Fă măcar o poză cu rezultatul final.');
      return;
    }
    setErr('');
    setPas(pas + 1);
  }
  const poze = (lista, tip) => (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
        {lista.map((p) => (
          <Image key={p.id} source={{ uri: p.uri }} style={{ width: 96, height: 96, borderRadius: R.sm, marginRight: 8, marginBottom: 8, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line }} />
        ))}
      </View>
      <Btn title={lista.length ? 'Mai fă o poză' : 'Fă poza'} icon="camera-outline" kind={lista.length ? 'ghost' : 'accent'} onPress={() => poza(tip)} />
    </View>
  );

  return (
    <Modal visible animationType="slide" onRequestClose={inapoi}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingTop: 44, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: C.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            {pas >= 3 ? (
              <TouchableOpacity onPress={() => setPas(pas - 1)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="chevron-back" size={22} color={C.accent} />
                <Text style={[TS.titleMd, { color: C.accent }]}>Înapoi</Text>
              </TouchableOpacity>
            ) : (
              <Text style={TS.titleMd}>Finalizare lucrare</Text>
            )}
            <TouchableOpacity onPress={async () => { if (listening) opreste(); await onSave(text); onClose(); }} accessibilityLabel="Închide" hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={26} color={C.muted} />
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {PASI.map((nume, i) => {
              const gata = i < pas;
              const activ = i === pas;
              return (
                <React.Fragment key={nume}>
                  <View style={{ alignItems: 'center', width: 58 }}>
                    <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: gata ? C.ok : activ ? C.accent : 'transparent', borderWidth: gata || activ ? 0 : 2, borderColor: C.muted }}>
                      {gata ? <Ionicons name="checkmark" size={18} color={C.onSignal} /> : <Text style={{ color: activ ? '#FFFFFF' : C.muted, fontWeight: '700' }}>{i + 1}</Text>}
                    </View>
                    <Text style={[TS.micro, { marginTop: 4, color: activ ? C.text : C.muted, textAlign: 'center' }]}>{nume}</Text>
                  </View>
                  {i < PASI.length - 1 && <View style={{ flex: 1, height: 2, marginBottom: 16, backgroundColor: gata ? C.ok : C.line }} />}
                </React.Fragment>
              );
            })}
          </View>
        </View>

        {pas >= 3 ? (
          <View style={{ flex: 1 }}>
            {pas === 3 ? (
              <Deviz
                key={'deviz-' + (genText.current === text.trim() ? 'x' : text.trim())}
                id={id} nav={nav} embedded
                auto={genText.current !== text.trim()}
                onNext={() => { genText.current = text.trim(); setPas(4); }}
                onEditText={() => { genText.current = text.trim(); setPas(1); }}
              />
            ) : (
              <Semnatura id={id} nav={nav} embedded onDone={onClose} />
            )}
          </View>
        ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
          {pas === 0 && (
            <>
              <Text style={[TS.titleMd, { marginBottom: 6 }]}>Poză de la început</Text>
              <Small style={{ marginBottom: 14 }}>Fotografiază instalația așa cum arată înainte să începi.</Small>
              {poze(inainte, 'inainte')}
            </>
          )}
          {pas === 1 && (
            <>
              <Text style={[TS.titleMd, { marginBottom: 6 }]}>Ce ai făcut?</Text>
              <Small style={{ marginBottom: 12 }}>Spune sau scrie ce ai lucrat și ce piese ai folosit. AI-ul face devizul din lista ta de prețuri.</Small>
              <Btn title={listening ? 'Oprește dictarea' : 'Dictează'} icon={listening ? 'stop-circle-outline' : 'mic-outline'} kind={listening ? 'danger' : 'accent'} onPress={listening ? opreste : porneste} />
              <Area value={text} onChangeText={setText} minHeight={140} placeholder="ex. am schimbat vasul de expansiune și am montat 2 robineți" />
              {!online && <Notice kind="warn" title="Fără semnal" text="Textul se salvează. Devizul se completează cu AI când ai internet." style={{ marginTop: 10 }} />}
              {err ? <Small style={{ color: C.danger, marginTop: 8 }}>{err}</Small> : null}
            </>
          )}
          {pas === 2 && (
            <>
              <Text style={[TS.titleMd, { marginBottom: 6 }]}>Poză finală</Text>
              <Small style={{ marginBottom: 14 }}>Fotografiază rezultatul. La pasul următor AI-ul face devizul.</Small>
              {poze(dupa, 'dupa')}
            </>
          )}
        </ScrollView>
        )}

        {pas < 3 && (
        <View style={{ flexDirection: 'row', padding: 16, borderTopWidth: 1, borderTopColor: C.line }}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Btn title={pas === 0 ? 'Închide' : 'Înapoi'} kind="ghost" onPress={inapoi} style={{ marginBottom: 0 }} />
          </View>
          <View style={{ flex: 2 }}>
            <Btn title="Continuă" onPress={inainteaza} style={{ marginBottom: 0 }} />
          </View>
        </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}
