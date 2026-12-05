import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Linking, View } from 'react-native';
import { plan } from '../logic';
import { Enter, spring } from '../motion';
import { askPermission, hasPermission, schedule, sendTest } from '../reminders';
import { useStore } from '../store';
import { Body, Button, Card, Chip, Chips, Screen, Sheet, Title } from '../ui';

/** The sun (or moon) travels across the sky to the hour you pick. */
function Sky({ hour }: { hour: number }) {
  const [width, setWidth] = useState(0);
  const v = useRef(new Animated.Value(hour)).current;
  useEffect(() => { spring(v, hour, { friction: 8, tension: 35 }).start(); }, [hour, v]);
  const night = hour >= 19;
  return (
    <View accessible accessibilityLabel={`Reminder hour ${hour}:00`} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: 96, borderRadius: 12, overflow: 'hidden', backgroundColor: night ? '#38101b' : hour >= 18 ? '#e8701a' : '#f6dfa0' }}>
      <Animated.View style={{ position: 'absolute', left: 0, width: 34, height: 34, borderRadius: 17, backgroundColor: night ? '#eef0df' : '#f2ab1d', borderWidth: 2, borderColor: '#38101b',
        transform: [
          { translateX: v.interpolate({ inputRange: [7, 21], outputRange: [14, Math.max(15, width - 48)] }) },
          { translateY: v.interpolate({ inputRange: [7, 9, 12, 18, 21], outputRange: [48, 24, 8, 44, 18] }) },
        ] }} />
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 20, backgroundColor: '#566a1e' }} />
    </View>
  );
}

export function Settings() {
  const { items, settings, setSettings, eraseAll } = useStore();
  const [allowed, setAllowed] = useState(true);
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState(false);
  const check = useCallback(() => { hasPermission().then(setAllowed); }, []);
  useEffect(() => { check(); const s = AppState.addEventListener('change', check); return () => s.remove(); }, [check]);
  const allow = async () => {
    if (await askPermission()) { setAllowed(true); schedule(plan(items, settings.hour)); }
    else Linking.openSettings();
  };
  return (
    <Screen>
      <Title>Settings</Title>
      <Enter index={1}><Card><Body muted size={13}>Mobile number</Body><Body bold>+91 {settings.mobile}</Body></Card></Enter>
      <Card>
        <Body bold>Remind me at</Body>
        <Sky hour={settings.hour} />
        <Chips>{[7, 9, 12, 18, 21].map((h) => <Chip key={h} title={h < 12 ? `${h} am` : h === 12 ? '12 noon' : `${h - 12} pm`} on={settings.hour === h} onPress={() => setSettings({ hour: h })} />)}</Chips>
        <Body muted size={13}>{allowed ? 'Notifications are allowed.' : 'Notifications are off, so reminders will not arrive.'}</Body>
        {!allowed && <Button title="Allow notifications" onPress={allow} />}
        <Button kind="line" title="Send a test reminder" onPress={async () => { if (!(await askPermission())) return setNote('Allow notifications first.'); await sendTest(); setNote('A test arrives in about 5 seconds.'); }} />
        {!!note && <Body>{note}</Body>}
      </Card>
      <Card><Body bold>Your data</Body><Body muted>Everything is kept only on this phone. Uninstalling the app or losing the phone loses it.</Body>
        <Button kind="danger" title="Erase all data" onPress={() => setConfirm(true)} />
      </Card>
      <Sheet visible={confirm} title="Erase everything?" onClose={() => setConfirm(false)}>
        <Body>All items, photos, places, reminders and your number are removed. It cannot be undone.</Body>
        <Button kind="danger" title="Erase all data" onPress={() => { setConfirm(false); eraseAll(); }} />
        <Button kind="line" title="Keep my data" onPress={() => setConfirm(false)} />
      </Sheet>
    </Screen>
  );
}
