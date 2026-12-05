import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../supabase';
import { kvGet, kvSet } from '../db';
import { APP_NAME } from '../config';
import { F } from '../fonts';
import { C, R } from '../theme';

// Paleta login-ului = tema aplicației (src/theme.js). Se schimbă acolo.
export const L = {
  bg: C.bg,
  text: C.text,
  muted: C.muted,
  hint: C.hint,
  line: C.line,
  focus: C.accent,
  btn: C.btn,
  btnText: C.btnText,
  danger: C.danger,
};

function Field({ label, icon, focused, children, right }) {
  return (
    <View style={{ marginBottom: 22 }}>
      <Text style={{ fontFamily: F.medium, fontSize: 13, color: focused ? L.focus : L.muted, marginBottom: 6 }}>{label}</Text>
      <View
        style={{
          flexDirection: 'row', alignItems: 'center',
          borderBottomWidth: focused ? 2 : 1, borderBottomColor: focused ? L.focus : L.line,
          paddingBottom: focused ? 0 : 1,
        }}
      >
        <Ionicons name={icon} size={18} color={focused ? L.focus : L.hint} style={{ marginRight: 10 }} />
        <View style={{ flex: 1 }}>{children}</View>
        {right}
      </View>
    </View>
  );
}

export default function Login({ onLoggedIn }) {
  const [email, setEmail] = useState('');
  const [parola, setParola] = useState('');
  const [arataParola, setArataParola] = useState(false);
  const [focus, setFocus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  // emailul folosit ultima dată rămâne completat
  useEffect(() => {
    kvGet('last_email').then((e) => { if (e) setEmail(e); }).catch(() => {});
  }, []);

  async function login() {
    setErr('');
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: parola });
      if (error) {
        setErr(/invalid|credentials/i.test(error.message) ? 'Email sau parolă greșite.' : 'Nu m-am putut conecta. Prima autentificare are nevoie de internet. (' + error.message + ')');
        return;
      }
      const { data: prof, error: e2 } = await supabase
        .from('users')
        .select('id, nume, company_id, rol')
        .eq('id', data.user.id)
        .single();
      if (e2 || !prof) {
        await supabase.auth.signOut();
        setErr('Contul nu are profil în firmă. Spune-i lui P2 să ruleze scriptul 03_seed.sql.');
        return;
      }
      if (prof.rol !== 'technician') {
        await supabase.auth.signOut();
        setErr('Acesta este un cont de patron. Folosește dashboardul web.');
        return;
      }
      await kvSet('last_email', email.trim());
      await kvSet('me', JSON.stringify(prof));
      onLoggedIn(prof);
    } catch (e) {
      setErr('Eroare: ' + (e?.message || e));
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = { fontFamily: F.regular, color: L.text, fontSize: 17, paddingVertical: 10 };
  const poateIntra = !!email && !!parola && !loading;

  return (
    <ScrollView
      style={{ backgroundColor: L.bg }}
      contentContainerStyle={{ paddingHorizontal: 28, paddingVertical: 40, flexGrow: 1, justifyContent: 'center' }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ alignItems: 'center', marginBottom: 40 }}>
        <Image source={require('../../assets/logo-full.png')} resizeMode="contain" accessibilityLabel={APP_NAME} style={{ width: 250, height: 52, marginBottom: 14 }} />
        <Text style={{ fontFamily: F.regular, fontSize: 16, color: L.muted, marginTop: 4, textAlign: 'center' }}>Intră în cont</Text>
      </View>

      <Field label="Email" icon="mail-outline" focused={focus === 'email'}>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="tehnician@firma.ro"
          placeholderTextColor={L.hint}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          onFocus={() => setFocus('email')}
          onBlur={() => setFocus(null)}
          style={inputStyle}
        />
      </Field>

      <Field
        label="Parola"
        icon="lock-closed-outline"
        focused={focus === 'parola'}
        right={
          <TouchableOpacity
            onPress={() => setArataParola((v) => !v)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel={arataParola ? 'Ascunde parola' : 'Arată parola'}
          >
            <Ionicons name={arataParola ? 'eye-off-outline' : 'eye-outline'} size={20} color={L.hint} />
          </TouchableOpacity>
        }
      >
        <TextInput
          value={parola}
          onChangeText={setParola}
          placeholder="••••••••"
          placeholderTextColor={L.hint}
          secureTextEntry={!arataParola}
          autoCapitalize="none"
          autoCorrect={false}
          onFocus={() => setFocus('parola')}
          onBlur={() => setFocus(null)}
          onSubmitEditing={() => { if (poateIntra) login(); }}
          returnKeyType="go"
          style={inputStyle}
        />
      </Field>

      {err ? (
        <Text style={{ fontFamily: F.regular, color: L.danger, fontSize: 14, marginBottom: 14 }}>{err}</Text>
      ) : null}

      <TouchableOpacity
        onPress={login}
        disabled={!poateIntra}
        activeOpacity={0.85}
        style={{
          height: 54, borderRadius: R.lg, backgroundColor: L.btn, alignItems: 'center', justifyContent: 'center',
          opacity: poateIntra || loading ? 1 : 0.4, marginTop: 10,
        }}
      >
        {loading ? (
          <ActivityIndicator color={L.btnText} />
        ) : (
          <Text style={{ fontFamily: F.semibold, color: L.btnText, fontSize: 17 }}>Intră</Text>
        )}
      </TouchableOpacity>

      <Text style={{ fontFamily: F.regular, fontSize: 13, color: L.hint, textAlign: 'center', marginTop: 24 }}>
        Internet doar la prima autentificare. Apoi merge și fără semnal.
      </Text>
    </ScrollView>
  );
}
