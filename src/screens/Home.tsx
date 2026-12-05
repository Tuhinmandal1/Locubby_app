import React, { useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { DATE_LABEL, daysUntil, level, pretty } from '../logic';
import { Box, buzz, CountUp, Enter, Hang, useDrawer } from '../motion';
import { ItemFilter, useNav } from '../nav';
import { useStore } from '../store';
import { Body, Button, DuePill, Empty, Screen, Title } from '../ui';
import { font, useTheme } from '../theme';
import { isExpired, isSoon, ItemRow } from './shared';

function Drawer({ n, label, color, onOpen }: { n: number; label: string; color: string; onOpen: () => void }) {
  const { style, ...press } = useDrawer(onOpen);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${n} ${label}`} {...press} style={{ width: '50%', padding: 4 }}>
      <Animated.View style={[{ backgroundColor: color, borderRadius: 8, alignItems: 'center', paddingVertical: 10, gap: 4 }, style]}>
        <CountUp to={n} style={{ fontFamily: font.head, fontSize: 34, color: '#38101b' }} />
        <View style={{ backgroundColor: '#fffaf0', borderWidth: 1.5, borderColor: '#38101b', borderRadius: 3, paddingHorizontal: 8 }}><Body size={12}><Animated.Text style={{ color: '#38101b' }}>{label}</Animated.Text></Body></View>
        <View style={{ width: 44, height: 11, borderBottomLeftRadius: 20, borderBottomRightRadius: 20, backgroundColor: '#38101bcc' }} />
      </Animated.View>
    </Pressable>
  );
}

export function Home() {
  const { items, places, boxes } = useStore(); const { open, tab } = useNav(); const t = useTheme();
  const [peek, setPeek] = useState(false);
  const live = items.filter((i) => !i.archived);
  const deadlines = live.flatMap((item) => item.dates.filter((d) => !d.done).map((date) => ({ item, date }))).sort((a, b) => a.date.due.localeCompare(b.date.due)).slice(0, 6);
  const recent = [...live].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3);
  const list = (f: ItemFilter) => () => tab('items', f);
  const colors = { green: t.olive, yellow: t.marigold, orange: t.tangerine, red: t.tomato };
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Title size={38}>Locubby</Title>
        <Pressable accessibilityLabel="Open the box" onPress={() => { buzz(); setPeek(!peek); }}><Box closed={!peek} fill={peek ? Math.min(live.length, 8) : 0} size={0.55} /></Pressable>
      </View>
      {/* The four numbers are drawers in one cabinet */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#38101b', borderRadius: 14, padding: 6 }}>
        <Drawer n={live.length} label="Items" color="#f2ab1d" onOpen={list('all')} />
        <Drawer n={places.length + boxes.length} label="Places and boxes" color="#a9c25a" onOpen={() => tab('places')} />
        <Drawer n={live.filter(isSoon).length} label="Due in 30 days" color="#f0876c" onOpen={list('soon')} />
        <Drawer n={live.filter(isExpired).length} label="Overdue" color="#e9d9a6" onOpen={list('expired')} />
      </View>
      <Button title="Add item" icon="plus" onPress={() => open({ name: 'edit' })} />
      {!live.length && <Empty title="Nothing stored yet" hint="Add the one thing you always search for, and say where it is." />}
      {deadlines.length > 0 && <Title size={21}>Coming up</Title>}
      {deadlines.map(({ item, date }, i) => (
        <Enter key={`${item.id}:${date.id}`} index={i + 1}>
          <Pressable accessibilityRole="button" onPress={() => open({ name: 'item', id: item.id })}>
            <Hang color={colors[level(daysUntil(date.due))]} index={i}>
              <Title size={17}>{item.name}</Title>
              <Body muted size={13}>{date.title || DATE_LABEL[date.type]}, {pretty(date.due)}</Body>
              <DuePill due={date.due} />
            </Hang>
          </Pressable>
        </Enter>
      ))}
      {recent.length > 0 && <Title size={21}>Recently touched</Title>}
      {recent.map((item, i) => <ItemRow key={item.id} item={item} index={i + 3} />)}
    </Screen>
  );
}
