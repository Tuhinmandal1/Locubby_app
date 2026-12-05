import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { plan } from '../logic';
import { Enter, spring } from '../motion';
import { useNav } from '../nav';
import { useStore } from '../store';
import { font, useTheme } from '../theme';
import { Body, Empty, Icon, Press, Screen, Title } from '../ui';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function Reminders() {
  const { items, settings } = useStore(); const { open } = useNav(); const t = useTheme();
  const upcoming = plan(items, settings.hour).slice(0, 40);
  const ring = useRef(new Animated.Value(0)).current;
  const shake = () => { ring.setValue(1); spring(ring, 0, { friction: 1.6, tension: 90 }).start(); };
  useEffect(shake, [ring]);
  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title>Reminders</Title>
        <Press label="Ring the bell" onPress={shake} style={{ padding: 8 }}>
          <Animated.View style={{ transformOrigin: 'top', transform: [{ rotate: ring.interpolate({ inputRange: [-1, 1], outputRange: ['-30deg', '30deg'] }) }] }}><Icon name="bell-ring" size={34} color={t.tomato} /></Animated.View>
        </Press>
      </View>
      <Body muted>These are waiting on your phone and arrive even when Locubby is closed.</Body>
      {!upcoming.length && <Empty title="No reminders yet" hint="Add an expiry or renewal date to an item. A reminder 5 days before is set for you." action="Add item" onAction={() => open({ name: 'edit' })} />}
      {/* Tear-off calendar leaves */}
      {upcoming.map((r, i) => {
        const d = new Date(r.at);
        return (
          <Enter key={r.key} index={i} x={i % 2 ? 40 : -40} y={0}>
            <Press onPress={() => open({ name: 'item', id: r.itemId })} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ width: 64, borderRadius: 8, overflow: 'hidden', backgroundColor: '#fffaf0', borderWidth: 1.5, borderColor: '#38101b', alignItems: 'center' }}>
                <View style={{ alignSelf: 'stretch', backgroundColor: '#9d2b2f', alignItems: 'center' }}><Animated.Text style={{ fontFamily: font.bold, color: '#fff8ea' }}>{MONTHS[d.getMonth()]}</Animated.Text></View>
                <Animated.Text style={{ fontFamily: font.head, fontSize: 28, color: '#38101b' }}>{d.getDate()}</Animated.Text>
              </View>
              <View style={{ flex: 1, justifyContent: 'center', borderBottomWidth: 1, borderColor: t.line }}>
                <Body bold>{r.title}</Body><Body muted size={13}>{r.body.replace(`${r.title}: `, "")}</Body>
              </View>
            </Press>
          </Enter>
        );
      })}
    </Screen>
  );
}
