import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, KeyboardAvoidingView, Pressable, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Anybody_800ExtraBold } from '@expo-google-fonts/anybody/800ExtraBold';
import { AtkinsonHyperlegible_400Regular } from '@expo-google-fonts/atkinson-hyperlegible/400Regular';
import { AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible/700Bold';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { buzz, Enter, spring } from './src/motion';
import { ItemFilter, Nav, Route, Tab } from './src/nav';
import { useTappedItem } from './src/reminders';
import { StoreProvider, useStore } from './src/store';
import { font, useTheme } from './src/theme';
import { Icon, IconName } from './src/ui';
import { Home } from './src/screens/Home';
import { ItemDetail } from './src/screens/ItemDetail';
import { ItemForm } from './src/screens/ItemForm';
import { Items } from './src/screens/Items';
import { Login } from './src/screens/Login';
import { Places } from './src/screens/Places';
import { Reminders } from './src/screens/Reminders';
import { Settings } from './src/screens/Settings';

const TABS: [Tab, string, IconName][] = [['home', 'Home', 'home-variant'], ['items', 'Find', 'magnify'], ['places', 'Places', 'file-cabinet'], ['reminders', 'Reminders', 'bell'], ['settings', 'Settings', 'cog']];

/** The marigold plate slides to the open tab, and that icon hops. */
function TabBar({ current, onPick }: { current: Tab; onPick: (t: Tab) => void }) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const index = TABS.findIndex(([id]) => id === current);
  const x = useRef(new Animated.Value(index)).current;
  const hop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    spring(x, index).start();
    hop.setValue(1);
    spring(hop, 0, { friction: 3 }).start();
  }, [index, x, hop]);
  const each = width / TABS.length;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: t.line, paddingTop: 6 }}>
      {width > 0 && <Animated.View style={{ position: 'absolute', top: 6, left: each / 2 - 28, width: 56, height: 29, borderRadius: 9, borderBottomWidth: 3, borderColor: '#38101b', backgroundColor: t.marigold,
        transform: [{ translateX: x.interpolate({ inputRange: [0, TABS.length - 1], outputRange: [0, each * (TABS.length - 1)] }) }] }} />}
      {TABS.map(([id, label, icon]) => {
        const on = id === current;
        return (
          <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { buzz(); onPick(id); }} style={{ flex: 1, alignItems: 'center', gap: 2, paddingBottom: 6 }}>
            <Animated.View style={{ height: 29, justifyContent: 'center', transform: [{ translateY: on ? hop.interpolate({ inputRange: [0, 1], outputRange: [0, -9] }) : 0 }] }}>
              <Icon name={icon} color={on ? '#38101b' : t.muted} />
            </Animated.View>
            <Text style={{ fontFamily: on ? font.bold : font.body, fontSize: 11.5, color: on ? t.ink : t.muted }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type Toast = { key: number; text: string; undo?: () => void };

function Shell() {
  const t = useTheme();
  const { settings } = useStore();
  const [current, setTab] = useState<Tab>('home');
  const [stack, setStack] = useState<Route[]>([]);
  const [filter, setFilter] = useState<ItemFilter>('all');
  const [note, setNote] = useState<Toast | null>(null);
  const side = useRef(1);
  const now = useRef<Tab>(current); now.current = current;
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), 4000);
    return () => clearTimeout(id);
  }, [note]);

  const nav = useMemo(() => ({
    open: (r: Route) => setStack((s) => [...s, r]),
    back: () => setStack((s) => s.slice(0, -1)),
    tab: (next: Tab, f?: ItemFilter) => {
      const order = TABS.map(([id]) => id);
      side.current = order.indexOf(next) >= order.indexOf(now.current) ? 1 : -1;
      setStack([]); setTab(next); setFilter(f ?? 'all');
    },
    toast: (text: string, undo?: () => void) => setNote({ key: Date.now(), text, undo }),
  }), []);

  // Android's back button
  const onBack = useCallback(() => {
    if (stack.length) { nav.back(); return true; }
    if (current !== 'home') { setTab('home'); return true; }
    return false;
  }, [stack.length, current, nav]);
  useEffect(() => { const s = BackHandler.addEventListener('hardwareBackPress', onBack); return () => s.remove(); }, [onBack]);

  // Tapping a reminder opens its item
  const tapped = useTappedItem();
  useEffect(() => { if (tapped) setStack([{ name: 'item', id: tapped.id }]); }, [tapped?.id, tapped?.stamp]);
  useEffect(() => { if (!settings.mobile) { setStack([]); setTab('home'); } }, [settings.mobile]);

  const route = stack[stack.length - 1];
  let screen: React.ReactNode;
  if (!settings.mobile) screen = <Login />;
  else if (route?.name === 'item') screen = <ItemDetail key={route.id} id={route.id} />;
  else if (route?.name === 'edit') screen = <ItemForm key={route.id ?? 'new'} id={route.id} />;
  else screen = { home: <Home />, items: <Items filter={filter} setFilter={setFilter} />, places: <Places />, reminders: <Reminders />, settings: <Settings /> }[current];

  return (
    <Nav.Provider value={nav}>
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
        <StatusBar style="auto" />
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          {/* Tabs slide in from the side you moved towards; item screens rise like a drawer. */}
          <Enter key={route ? `${route.name}:${route.id}` : settings.mobile ? current : 'login'} x={route ? 0 : side.current * 36} y={route ? 60 : 0} style={{ flex: 1 }}>{screen}</Enter>
          {note && (
            <Enter key={note.key} y={40} style={{ position: 'absolute', left: 14, right: 14, bottom: 10 }}>
              <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.ink, borderRadius: 12, padding: 14 }}>
                <Text style={{ flex: 1, fontFamily: font.body, color: t.bg }}>{note.text}</Text>
                {note.undo && <Pressable accessibilityRole="button" hitSlop={12} onPress={() => { note.undo?.(); setNote(null); }}><Text style={{ fontFamily: font.bold, color: t.marigold }}>Undo</Text></Pressable>}
              </View>
            </Enter>
          )}
        </KeyboardAvoidingView>
        {!!settings.mobile && !route && <TabBar current={current} onPick={(id) => nav.tab(id)} />}
      </SafeAreaView>
    </Nav.Provider>
  );
}

export default function App() {
  const [loaded, error] = useFonts({ Anybody_800ExtraBold, AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <StoreProvider><Shell /></StoreProvider>
    </SafeAreaProvider>
  );
}
