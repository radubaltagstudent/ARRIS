import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, Modal, FlatList, Switch, AppState } from 'react-native';
import { all, get, run, tx } from '../db';
import { supabase } from '../supabase';
import { state as syncState, localChanged, mesajEroareAi } from '../sync';
import { potriveste } from '../matcher';
import { Ionicons } from '@expo/vector-icons';
import { Btn, Card, H, P, Small, BackLink, Link, Area, Field, TS } from '../ui';
import { C, R } from '../theme';
import { uuid, money, lineTotal, linesTotal, norm } from '../util';

// Dictarea vocală folosește modulul nativ expo-speech-recognition (merge în APK, nu în Expo Go)
let SR = null;
try {
  SR = require('expo-speech-recognition');
} catch (e) {
  SR = null;
}
const useSREvent = SR ? SR.useSpeechRecognitionEvent : () => {};

export default function Deviz({ id, nav, auto, embedded, onNext, onEditText }) {
  const [text, setText] = useState('');
  const [lines, setLines] = useState([]);
  const [items, setItems] = useState([]);
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [picker, setPicker] = useState(false);
  const [q, setQ] = useState('');
  const [offlineVoice, setOfflineVoice] = useState(false);
  const [autoGo, setAutoGo] = useState(false);
  const base = useRef('');
  const aiText = useRef(''); // textul pentru care AI-ul a generat deja devizul
  const inceput = useRef(null); // starea la deschidere: ca să salvăm doar dacă s-a schimbat ceva
  const curent = useRef({ text: '', lines: [] });
  curent.current.text = text;
  curent.current.lines = lines;
  const semn = (t, ls) => JSON.stringify([String(t).trim(), ls.map((l) => [l.id, String(l.cantitate), l.incert ? 1 : 0])]);

  useEffect(() => {
    (async () => {
      const j = await get('SELECT dictare_text, ai_pending FROM jobs WHERE id = ?', [id]);
      const t0 = j?.dictare_text || '';
      const l0 = await all('SELECT * FROM job_lines WHERE job_id = ?', [id]);
      setText(t0);
      setLines(l0);
      setItems(await all('SELECT * FROM price_items ORDER BY denumire'));
      inceput.current = { text: t0.trim(), sig: semn(t0, l0), pending: j?.ai_pending ? 1 : 0 };
      // textul acesta a fost deja procesat de AI (devizul există și nu așteaptă AI-ul)
      if (!j?.ai_pending && l0.length > 0) aiText.current = t0.trim();
      // venit din wizard: generăm devizul cu AI imediat
      if (auto && t0.trim().length >= 3) setAutoGo(true);
    })();
  }, [id]);

  useEffect(() => {
    if (autoGo) { setAutoGo(false); genereaza(); }
  }, [autoGo]);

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

  async function porneste() {
    setErr('');
    const m = SR && SR.ExpoSpeechRecognitionModule;
    if (!m) {
      setErr('Dictarea în aplicație nu e disponibilă pe această versiune. Folosește microfonul de pe tastatura telefonului.');
      return;
    }
    try {
      const perm = await m.requestPermissionsAsync();
      if (!perm.granted) {
        setErr('Permite accesul la microfon din setările telefonului.');
        return;
      }
      base.current = text.trim();
      m.start({
        lang: 'ro-RO',
        interimResults: true,
        continuous: true,
        requiresOnDeviceRecognition: offlineVoice || !syncState.online,
      });
    } catch (e) {
      setErr('Nu am putut porni dictarea: ' + (e?.message || e));
    }
  }
  function opreste() {
    try { SR.ExpoSpeechRecognitionModule.stop(); } catch (e) { /* nimic */ }
  }

  async function genereaza() {
    setLoading(true);
    setErr('');
    setInfo('');
    let propuse = null;
    if (syncState.online) {
      try {
        const { data, error } = await supabase.functions.invoke('dictare', { body: { text } });
        if (error) throw new Error(await mesajEroareAi(error));
        if (data && data.eroare) throw new Error(data.eroare);
        if (data && data.irelevant) {
          // textul nu are legătură cu serviciile firmei: nu schimbăm devizul
          setErr(data.mesaj || 'Asta nu intră în serviciile firmei. Descrie ce ai lucrat.');
          aiText.current = text.trim();
          setLoading(false);
          return;
        }
        propuse = (data.linii || [])
          .map((l) => {
            const it = items.find((i) => i.id === l.price_item_id);
            return it ? { price_item_id: it.id, denumire: it.denumire, cantitate: l.cantitate, pret: it.pret, tva: it.tva, sursa: 'dictare', incert: l.incert ? 1 : 0 } : null;
          })
          .filter(Boolean);
        aiText.current = text.trim();
        setInfo('Devizul a fost generat de AI din lista ta de prețuri. Verifică fiecare linie.');
      } catch (e) {
        setErr('AI-ul nu a răspuns (' + (e?.message || e) + '). Am folosit potrivirea de pe telefon: verifică liniile cu atenție.');
        propuse = null;
      }
    } else {
      setInfo('Fără semnal: am potrivit local ce am putut. Textul rămâne salvat, iar când ai internet AI-ul completează devizul automat. Verifică liniile.');
    }
    if (!propuse) propuse = potriveste(text, items);
    if (propuse.length === 0) {
      setErr('Nu am găsit nimic din lista de prețuri în ce ai scris. Descrie piesele, manopera sau deplasarea făcută.');
      setLoading(false);
      return;
    }
    setLines((prev) => [...prev.filter((l) => l.sursa === 'manual'), ...propuse.map((p) => ({ id: uuid(), ...p }))]);
    setLoading(false);
  }

  const setQty = (lid, v) => setLines((ls) => ls.map((l) => (l.id === lid ? { ...l, cantitate: Number(String(v).replace(',', '.')) || 0, incert: 0 } : l)));
  const stergeL = (lid) => setLines((ls) => ls.filter((l) => l.id !== lid));
  const adauga = (it) => {
    setLines((ls) => [...ls, { id: uuid(), price_item_id: it.id, denumire: it.denumire, cantitate: 1, pret: it.pret, tva: it.tva, sursa: 'manual', incert: 0 }]);
    setPicker(false);
    setQ('');
  };

  // Salvare unică: pentru buton, „Înapoi”, ieșirea din ecran și trecerea aplicației în fundal.
  // Dacă ai dictat offline și pleci fără să apeși „Salvează”, textul și liniile se păstrează, iar AI-ul le completează la reconectare.
  const salveaza = useCallback(async () => {
    const { text: t, lines: ls } = curent.current;
    const start = inceput.current;
    if (!start || semn(t, ls) === start.sig) return; // nimic schimbat
    const bune = ls.filter((l) => Number(l.cantitate) > 0);
    const textNou = t.trim() !== start.text;
    // AI-ul trebuie să ruleze dacă textul e nou și nu a fost generat de AI, sau dacă așteaptă deja
    const aiPending = t.trim().length >= 3 && (textNou ? aiText.current !== t.trim() : start.pending === 1) ? 1 : 0;
    inceput.current = { text: t.trim(), sig: semn(t, ls), pending: aiPending };
    await tx(async () => {
      await run('DELETE FROM job_lines WHERE job_id = ?', [id]);
      for (const l of bune) {
        await run('INSERT INTO job_lines (id, job_id, price_item_id, denumire, cantitate, pret, tva, sursa, incert) VALUES (?,?,?,?,?,?,?,?,?)', [
          l.id, id, l.price_item_id, l.denumire, Number(l.cantitate), l.pret, l.tva, l.sursa, l.incert ? 1 : 0,
        ]);
      }
      await run('UPDATE jobs SET dictare_text = ?, lines_dirty = 1, dirty = 1, ai_pending = ? WHERE id = ?', [t, aiPending, id]);
    });
    await localChanged();
  }, [id]);

  async function salveazaSiInapoi() {
    await salveaza();
    nav.back();
  }

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') salveaza();
    });
    return () => {
      sub.remove();
      salveaza();
    };
  }, [salveaza]);

  const filtrate = items.filter((i) => !q || norm(i.denumire + ' ' + (i.sinonime || '')).includes(norm(q)));
  const nesigure = lines.filter((l) => l.incert).length;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      {!embedded && <BackLink title="Înapoi la lucrare" onPress={salveazaSiInapoi} />}
      {embedded ? (
        <>
          <H>Devizul tău</H>
          {loading ? <Small style={{ marginBottom: 10 }}>AI-ul face devizul…</Small> : null}
          {text.trim() ? <Small style={{ marginBottom: 10 }} numberOfLines={3}>„{text.trim()}”</Small> : null}
        </>
      ) : (
        <>
      <H>Ce ai lucrat?</H>
      <Area
        value={text} onChangeText={setText} minHeight={110} placeholder='Ex.: am schimbat pompa de circulație și am lucrat două ore'
        style={{ fontSize: 17 }}
      />
      <Btn title={listening ? 'Oprește dictarea' : 'Dictează'} icon={listening ? 'stop' : 'mic-outline'} kind={listening ? 'danger' : 'accent'} onPress={listening ? opreste : porneste} />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
        <Switch value={offlineVoice} onValueChange={setOfflineVoice} trackColor={{ false: C.line, true: C.accent }} thumbColor={C.text} ios_backgroundColor={C.line} />
        <Small style={{ flex: 1, marginLeft: 8 }}>Dictare pe telefon, fără internet (necesită pachetul de limbă română descărcat)</Small>
      </View>
      <Btn title="Generează devizul" onPress={genereaza} loading={loading} disabled={text.trim().length < 3} />
        </>
      )}
      {err ? <Text style={[TS.small, { fontSize: 14, color: C.danger, marginBottom: 10 }]}>{err}</Text> : null}
      {info ? <Text style={[TS.small, { fontSize: 14, color: C.ok, marginBottom: 10 }]}>{info}</Text> : null}

      <H style={{ marginTop: 14 }}>Deviz</H>
      {nesigure > 0 && <Small style={{ color: C.warn, marginBottom: 6 }}>{nesigure} linii marcate „verifică”: confirmă articolul și cantitatea.</Small>}
      {lines.length === 0 && <Small style={{ marginBottom: 8 }}>Nicio linie încă. Dictează sau adaugă manual.</Small>}
      {lines.map((l) => (
        <Card key={l.id} style={l.incert ? { borderColor: C.warn } : null}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[TS.titleSm, { fontSize: 16 }]}>{l.denumire}</Text>
              {l.incert ? <Text style={[TS.small, { color: C.warn, marginTop: 2 }]}>Verifică articolul și cantitatea</Text> : null}
            </View>
            <TouchableOpacity onPress={() => stergeL(l.id)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel="Șterge linia">
              <Ionicons name="trash-outline" size={20} color={C.danger} />
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
            <TextInput
              defaultValue={String(l.cantitate)} keyboardType="decimal-pad" onChangeText={(v) => setQty(l.id, v)}
              selectionColor={C.accent} cursorColor={C.accent}
              style={[TS.input, { width: 72, borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 6, fontSize: 16, textAlign: 'center' }]}
            />
            <Text style={[TS.small, { marginLeft: 10, flex: 1 }]}>× {money(l.pret)} + TVA {l.tva}%</Text>
            <Text style={[TS.titleSm, { fontSize: 16 }]}>{money(lineTotal(l))}</Text>
          </View>
        </Card>
      ))}
      <Btn title="Adaugă articol din listă" kind="ghost" icon="add" onPress={() => setPicker(true)} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14, marginTop: 4, marginBottom: 14 }}>
        <Text style={TS.label}>Total cu TVA</Text>
        <Text style={TS.titleLg}>{money(linesTotal(lines))}</Text>
      </View>
      {embedded ? (
        <>
          <Btn title="Continuă la semnătură" icon="arrow-forward" onPress={async () => { await salveaza(); onNext(); }} disabled={lines.filter((l) => Number(l.cantitate) > 0).length === 0} />
          <Btn title="Modifică ce ai făcut" kind="ghost" icon="create-outline" onPress={async () => { await salveaza(); onEditText(); }} />
        </>
      ) : (
        <Btn title="Salvează devizul" onPress={salveazaSiInapoi} />
      )}

      <Modal visible={picker} animationType="slide" onRequestClose={() => setPicker(false)}>
        <View style={{ flex: 1, padding: 16, paddingTop: 48, backgroundColor: C.bg }}>
          <H>Alege articol</H>
          <Field icon="search-outline" value={q} onChangeText={setQ} placeholder="Caută (ex.: pompă, sifon)" autoFocus style={{ marginBottom: 12 }} />
          <FlatList
            data={filtrate} keyExtractor={(i) => i.id} keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => adauga(item)} style={{ backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, padding: 14, borderRadius: R.md, marginBottom: 8 }}>
                <Text style={[TS.titleSm, { fontSize: 16 }]}>{item.denumire}</Text>
                <Small>{item.unitate} • {money(item.pret)} fără TVA</Small>
              </TouchableOpacity>
            )}
          />
          <Btn title="Închide" kind="ghost" onPress={() => setPicker(false)} />
        </View>
      </Modal>
    </ScrollView>
  );
}
