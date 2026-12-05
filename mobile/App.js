import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, BackHandler, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { FONT_FILES } from './src/fonts';
import { getDb, kvGet, kvSet, run } from './src/db';
import { supabase } from './src/supabase';
import { startAutoSync, syncAll, countPending } from './src/sync';
import { ensureTracking, stopTracking } from './src/tracking';
import { C } from './src/theme';
import Login from './src/screens/Login';
import Jobs from './src/screens/Jobs';
import Job from './src/screens/Job';
import Deviz from './src/screens/Deviz';
import Semnatura from './src/screens/Semnatura';

export default function App() {
  const [fontsLoaded] = useFonts(FONT_FILES);
  const [boot, setBoot] = useState(true);
  const [me, setMe] = useState(null);
  const [stack, setStack] = useState([{ name: 'jobs' }]);

  useEffect(() => {
    (async () => {
      try {
        await getDb();
        const m = await kvGet('me');
        if (m) setMe(JSON.parse(m));
      } finally {
        setBoot(false);
      }
    })();
  }, []);

  // pornește sincronizarea automată și urmărirea (dacă există o lucrare în lucru) după autentificare
  useEffect(() => {
    if (!me) return undefined;
    const stop = startAutoSync();
    ensureTracking();
    countPending();
    setTimeout(syncAll, 800);
    return stop;
  }, [me]);

  const nav = {
    go: (name, params) => setStack((s) => [...s, { name, params }]),
    back: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)),
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        nav.back();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length]);

  const logout = useCallback(async () => {
    try { await stopTracking(); } catch (e) { /* nimic */ }
    await supabase.auth.signOut().catch(() => {});
    for (const t of ['jobs', 'job_lines', 'photos', 'signatures', 'locations', 'price_items', 'templates']) {
      await run(`DELETE FROM ${t}`);
    }
    await kvSet('me', null);
    await kvSet('active_job', null);
    setStack([{ name: 'jobs' }]);
    setMe(null);
  }, []);

  if (boot || !fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator size="large" color={C.accent} />
      </View>
    );
  }

  const top = stack[stack.length - 1];
  let screen;
  if (!me) screen = <Login onLoggedIn={(p) => { setStack([{ name: 'jobs' }]); setMe(p); }} />;
  else if (top.name === 'job') screen = <Job key={top.params.id} id={top.params.id} nav={nav} />;
  else if (top.name === 'deviz') screen = <Deviz id={top.params.id} nav={nav} />;
  else if (top.name === 'semnatura') screen = <Semnatura id={top.params.id} nav={nav} />;
  else screen = <Jobs me={me} nav={nav} onLogout={logout} />;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        <StatusBar style="light" />
        {screen}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
