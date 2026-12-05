import React, { useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { DATE_LABEL, daysUntil, itemPath, Item, ItemDate, level, nextDue, pretty } from '../logic';
import { DayNotches, Enter, Hang, Stamp } from '../motion';
import { useNav } from '../nav';
import { useStore } from '../store';
import { Body, Button, Card, DuePill, Empty, Path, Screen, Sheet, Title } from '../ui';
import { LocationPicker } from './LocationPicker';
import { useTheme } from '../theme';

export function ItemDetail({ id }: { id: string }) {
  const { items, places, boxes, categories, save, remove } = useStore(); const nav = useNav();
  const t = useTheme();
  const [confirm, setConfirm] = useState(false);
  const [showNumber, setShowNumber] = useState(false);
  const item = items.find((i) => i.id === id);
  if (!item) return <Screen><Empty title="This item was deleted" hint="Go back to your list." action="Back" onAction={nav.back} /></Screen>;

  const update = (patch: Partial<Item>, text: string) => save('items', { ...item, ...patch, updatedAt: Date.now(), history: [...item.history, { at: Date.now(), text }] });
  const complete = (d: ItemDate) => {
    nav.toast(d.repeat === 'none' ? 'Stamped as done' : `Moved on to ${pretty(nextDue(d.due, d.repeat, d.anchorDay))}`);
    const next = d.repeat === 'none' ? { ...d, done: true } : { ...d, due: nextDue(d.due, d.repeat, d.anchorDay), snoozeUntil: undefined };
    update({ dates: item.dates.map((x) => (x.id === d.id ? next : x)) }, `${DATE_LABEL[d.type]} for ${pretty(d.due)} marked done`);
  };
  const snooze = (d: ItemDate) => update({ dates: item.dates.map((x) => (x.id === d.id ? { ...x, snoozeUntil: Date.now() + 864e5 } : x)) }, 'Reminder snoozed for one day');
  const qty = Number(item.quantity) || 0;
  const countable = categories.find((c) => c.id === item.categoryId)?.preset !== 'document';
  const rows: [string, string][] = [
    ['Category', categories.find((c) => c.id === item.categoryId)?.name ?? 'Other'], ['Description', item.description], ['Brand', item.brand], ['Model', item.model],
    ['Purchased or issued', pretty(item.purchaseDate)], ['Price', item.price && `₹${item.price}`], ['Tags', item.tags], ['Notes', item.notes],
    ...item.custom.map((c) => [c.label, c.value] as [string, string]),
  ];

  return (
    <Screen>
      <Button kind="line" icon="arrow-left" title="Back" onPress={nav.back} />
      <Hang color={categories.find((c) => c.id === item.categoryId)?.color ?? t.marigold} nudge={`${item.placeId}:${item.boxId}:${item.quantity}`}>
        <Title size={32}>{item.name}</Title>
        <Body muted>{categories.find((c) => c.id === item.categoryId)?.name}</Body>
      </Hang>
      {item.photos.length > 0 && <ScrollView horizontal contentContainerStyle={{ gap: 10 }}>{item.photos.map((uri) => <Image key={uri} source={{ uri }} style={{ width: 220, height: 220, borderRadius: 16 }} />)}</ScrollView>}
      <Card><Body bold>Where it is</Body>
        {/* The path builds one step at a time, and replays after a move */}
        {itemPath(places, boxes, item).length ? itemPath(places, boxes, item).map((step, i, all) => (
          <Enter key={`${item.placeId}:${item.boxId}:${i}`} index={i * 3} x={-24} y={0}>
            <View style={{ marginLeft: i * 16, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 7, borderWidth: 1.5, borderColor: t.line, backgroundColor: i === all.length - 1 ? t.marigold : t.bg }}>
              <Body bold={i === all.length - 1}><Text style={{ color: i === all.length - 1 ? '#38101b' : t.ink }}>{step}</Text></Body>
            </View>
          </Enter>
        )) : <Path parts={[]} />}
        <LocationPicker label="Move it" value={item} onChange={(spot) => update(spot, `Moved to ${itemPath(places, boxes, spot).join(' › ') || 'no location'}`)} />
      </Card>
      {countable && (
      <Card>
        <Body bold>Quantity: {item.quantity || '0'} {item.unit}</Body>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <Button kind="line" title="Use one" onPress={() => update({ quantity: String(Math.max(0, qty - 1)) }, 'Used one')} />
          <Button kind="line" title="Add one" onPress={() => update({ quantity: String(qty + 1) }, 'Added one')} />
        </View>
      </Card>
      )}
      {item.dates.map((d) => (
        <Card key={d.id}>
          <Body bold>{d.title || DATE_LABEL[d.type]}: {pretty(d.due)}</Body>
          {d.done ? <Stamp text="Done" /> : <>
            <DuePill due={d.due} />
            <DayNotches days={daysUntil(d.due)} color={{ green: t.olive, yellow: t.marigold, orange: t.tangerine, red: t.tomato }[level(daysUntil(d.due))]} />
          </>}
          <Body muted size={13}>Reminders: {d.offsets.length ? [...d.offsets].sort((a, b) => b - a).map((n) => (n === 0 ? 'on the day' : `${n} days before`)).join(', ') : 'none'}</Body>
          {!d.done && <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}><Button kind="line" title="Mark done" onPress={() => complete(d)} /><Button kind="line" title="Remind me tomorrow" onPress={() => snooze(d)} /></View>}
        </Card>
      ))}
      <Card>
        {rows.filter(([, v]) => v).map(([k, v], i) => <View key={i}><Body muted size={13}>{k}</Body><Body>{v}</Body></View>)}
        {!!item.documentNumber && <View style={{ gap: 6 }}><Body muted size={13}>Document number</Body><Body>{showNumber ? item.documentNumber : '••••••••'}</Body><Button kind="line" title={showNumber ? 'Hide number' : 'Show number'} onPress={() => setShowNumber(!showNumber)} /></View>}
      </Card>
      <Button title="Edit or add reminder" icon="pencil" onPress={() => nav.open({ name: 'edit', id: item.id })} />
      <Button kind="line" icon="archive" title={item.archived ? 'Restore from archive' : 'Archive'} onPress={() => update({ archived: !item.archived }, item.archived ? 'Restored' : 'Archived')} />
      <Button kind="danger" icon="delete" title="Delete" onPress={() => setConfirm(true)} />
      <Title size={20}>History</Title>
      {[...item.history].reverse().map((h, i) => <Body key={i} muted size={13}>{new Date(h.at).toLocaleDateString('en-IN')}: {h.text}</Body>)}
      <Sheet visible={confirm} title={`Delete ${item.name}?`} onClose={() => setConfirm(false)}>
        <Body>This removes its photos, dates and history from this phone. It cannot be undone.</Body>
        <Button kind="danger" title="Delete item" onPress={() => { setConfirm(false); remove('items', item.id); nav.back(); }} />
        <Button kind="line" title="Keep it" onPress={() => setConfirm(false)} />
      </Sheet>
    </Screen>
  );
}
