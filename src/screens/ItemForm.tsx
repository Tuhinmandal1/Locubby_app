import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { DateField } from '../DateField';
import { Category, catchUp, DATE_LABEL, DateType, emptyItem, fromISO, Item, ItemDate, itemPath, OFFSETS, Preset, pretty, uid } from '../logic';
import { Enter, Hang, Stow } from '../motion';
import { useNav } from '../nav';
import { addPhoto, removePhoto } from '../photos';
import { useStore } from '../store';
import { Body, Button, Card, Chip, Chips, Field, Press, Screen, Title } from '../ui';
import { LocationPicker } from './LocationPicker';

// The extra fields each kind of category shows first.
const SHOWS: Record<Preset, (keyof Item)[]> = {
  document: ['documentNumber', 'purchaseDate'],
  consumable: ['quantity', 'unit', 'purchaseDate'],
  device: ['brand', 'model', 'purchaseDate', 'price'],
  general: ['quantity', 'purchaseDate'],
};
const FIRST_DATE: Record<Preset, DateType> = { document: 'expiry', consumable: 'expiry', device: 'warranty', general: 'custom' };
const TEXT: [keyof Item, string][] = [['documentNumber', 'Document number'], ['brand', 'Brand'], ['model', 'Model'], ['quantity', 'Quantity'], ['unit', 'Unit (litre, pack, strip)'], ['price', 'Price (₹)']];
const COLORS = ['#f2ab1d', '#a9c25a', '#f0876c', '#e9d9a6', '#e8701a', '#f3a7a0'];

export function ItemForm({ id }: { id?: string }) {
  const { items, places, boxes, categories, settings, save } = useStore(); const nav = useNav();
  const original = items.find((i) => i.id === id);
  const [item, setItem] = useState<Item>(() => original ?? emptyItem('documents'));
  const [all, setAll] = useState(!!original);
  const [error, setError] = useState('');
  const [newCategory, setNewCategory] = useState<string | null>(null);
  const [stowing, setStowing] = useState(false);
  const set = (patch: Partial<Item>) => setItem((i) => ({ ...i, ...patch }));
  const setDate = (dateId: string, patch: Partial<ItemDate>) => setItem((i) => ({ ...i, dates: i.dates.map((d) => (d.id === dateId ? { ...d, ...patch } : d)) }));
  const preset = categories.find((c) => c.id === item.categoryId)?.preset ?? 'general';
  const visible = (key: keyof Item) => all || SHOWS[preset].includes(key) || (!!item[key] && key !== 'quantity');

  const addDate = () => set({ dates: [...item.dates, { id: uid(), type: FIRST_DATE[preset], title: '', due: '', offsets: [5], repeat: 'none', anchorDay: 1, done: false }] });
  const photo = async (from: 'camera' | 'gallery') => { const uri = await addPhoto(from); if (uri) setItem((i) => ({ ...i, photos: [...i.photos, uri] })); };

  const createCategory = () => {
    const name = newCategory?.trim();
    if (!name) return;
    const c: Category = { id: uid(), name, color: COLORS[categories.length % COLORS.length], preset: 'general' };
    save('categories', c); set({ categoryId: c.id }); setNewCategory(null);
  };

  const submit = () => {
    if (!item.name.trim()) return setError('Give the item a name.');
    if (item.dates.some((d) => !d.due)) return setError('Choose a day for every date, or remove the empty one.');
    // Keep a record of earlier dates when one is changed, for renewals.
    const changed = (original?.dates ?? []).filter((o) => item.dates.some((d) => d.id === o.id && d.due !== o.due))
      .map((o) => ({ at: Date.now(), text: `${DATE_LABEL[o.type]} was ${o.due}` }));
    original?.photos.filter((p) => !item.photos.includes(p)).forEach(removePhoto);
    save('items', {
      ...item, name: item.name.trim(), updatedAt: Date.now(),
      dates: item.dates.map((d) => {
        const same = original?.dates.find((o) => o.id === d.id && o.due === d.due);
        return {
          ...d,
          anchorDay: same?.anchorDay ?? fromISO(d.due).getDate(),
          // A new date that is already close still gets one reminder.
          snoozeUntil: same && same.offsets.join() === d.offsets.join() ? d.snoozeUntil : catchUp(d.due, d.offsets, settings.hour),
        };
      }),
      history: [...item.history, ...changed, { at: Date.now(), text: original ? 'Details edited' : 'Added' }],
    });
    setStowing(true);
  };

  if (stowing) return <Stow name={item.name.trim()} onDone={nav.back} />;
  const category = categories.find((c) => c.id === item.categoryId);
  const firstDue = item.dates.find((d) => d.due)?.due;

  return (
    <Screen>
      <Title>{original ? 'Edit item' : 'Add item'}</Title>
      {/* The tag writes itself as you fill in the form */}
      <Hang color={category?.color ?? '#f2ab1d'} nudge={`${item.categoryId}:${item.placeId}:${item.boxId}:${firstDue}`}>
        <Title size={22}>{item.name.trim() || 'Your item'}</Title>
        <Body muted size={13}>{itemPath(places, boxes, item).join('  ›  ') || 'Where will it live?'}</Body>
        <Body size={13}>{category?.name}{firstDue ? `, due ${pretty(firstDue)}` : ''}</Body>
      </Hang>
      <Field label="Name" value={item.name} onChangeText={(name) => { set({ name }); setError(''); }} placeholder="Passport, Milk, Laptop" />
      <Body bold size={14}>Category</Body>
      <Chips>
        {categories.map((c) => <Chip key={c.id} title={c.name} on={c.id === item.categoryId} onPress={() => set({ categoryId: c.id })} />)}
        <Chip title="+ New" onPress={() => setNewCategory('')} />
      </Chips>
      {newCategory !== null && <Card><Field label="New category name" value={newCategory} onChangeText={setNewCategory} autoFocus /><Button title="Create category" onPress={createCategory} /></Card>}
      <LocationPicker label="Location" value={item} onChange={(spot) => set(spot)} />

      <Title size={21}>Important dates</Title>
      {item.dates.map((d) => (
        <Enter key={d.id}><Card>
          <Chips>{(Object.keys(DATE_LABEL) as DateType[]).map((type) => <Chip key={type} title={DATE_LABEL[type]} on={d.type === type} onPress={() => setDate(d.id, { type })} />)}</Chips>
          {d.type === 'custom' && <Field label="What is it for?" value={d.title} onChangeText={(title) => setDate(d.id, { title })} />}
          <DateField label="Date" value={d.due} onChange={(due) => { setDate(d.id, { due, done: false, snoozeUntil: undefined }); setError(''); }} />
          <Body bold size={14}>Remind me (days before)</Body>
          <Chips>{[...new Set([...OFFSETS, ...d.offsets])].sort((a, b) => b - a).map((n) => (
            <Chip key={n} title={n === 0 ? 'On the day' : String(n)} on={d.offsets.includes(n)}
              onPress={() => setDate(d.id, { offsets: d.offsets.includes(n) ? d.offsets.filter((x) => x !== n) : [...d.offsets, n] })} />
          ))}</Chips>
          <Field label="Other number of days" keyboardType="number-pad" maxLength={3} placeholder="Type, then press done" returnKeyType="done"
            onEndEditing={(e) => { const n = Number(e.nativeEvent.text); if (e.nativeEvent.text && n >= 0 && !d.offsets.includes(n)) setDate(d.id, { offsets: [...d.offsets, n] }); }} />
          <Body bold size={14}>Repeats</Body>
          <Chips>{(['none', 'monthly', 'yearly'] as const).map((r) => <Chip key={r} title={r === 'none' ? 'Never' : r === 'monthly' ? 'Every month' : 'Every year'} on={d.repeat === r} onPress={() => setDate(d.id, { repeat: r })} />)}</Chips>
          <Button kind="danger" title="Remove this date" onPress={() => set({ dates: item.dates.filter((x) => x.id !== d.id) })} />
        </Card></Enter>
      ))}
      <Button kind="line" icon="calendar-plus" title="Add a date" onPress={addDate} />

      {TEXT.filter(([k]) => visible(k)).map(([k, label]) => (
        <Field key={k} label={label} value={item[k] as string} onChangeText={(v) => set({ [k]: v } as Partial<Item>)} secureTextEntry={k === 'documentNumber'}
          keyboardType={k === 'price' || k === 'quantity' ? 'decimal-pad' : 'default'} />
      ))}
      {visible('purchaseDate') && <DateField label={preset === 'document' ? 'Issue date' : 'Purchase date'} value={item.purchaseDate} onChange={(purchaseDate) => set({ purchaseDate })} />}

      <Body bold size={14}>Photos</Body>
      {item.photos.length > 0 && <Chips>{item.photos.map((uri) => (
        <Press key={uri} label="Remove photo" onPress={() => set({ photos: item.photos.filter((p) => p !== uri) })}>
          <Image source={{ uri }} style={{ width: 84, height: 84, borderRadius: 12 }} /><Body muted size={12}>Tap to remove</Body>
        </Press>
      ))}</Chips>}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button kind="line" icon="camera" title="Camera" onPress={() => photo('camera')} /></View>
        <View style={{ flex: 1 }}><Button kind="line" icon="image" title="Gallery" onPress={() => photo('gallery')} /></View>
      </View>

      {all ? (
        <>
          <Field label="Description" value={item.description} onChangeText={(description) => set({ description })} multiline />
          <Field label="Tags" value={item.tags} onChangeText={(tags) => set({ tags })} placeholder="travel, important" />
          <Field label="Notes" value={item.notes} onChangeText={(notes) => set({ notes })} multiline />
          {item.custom.map((c, k) => (
            <Card key={k}>
              <Field label="Field name" value={c.label} onChangeText={(label) => set({ custom: item.custom.map((x, i) => (i === k ? { ...x, label } : x)) })} />
              <Field label="Value" value={c.value} onChangeText={(value) => set({ custom: item.custom.map((x, i) => (i === k ? { ...x, value } : x)) })} />
              <Button kind="danger" title="Remove field" onPress={() => set({ custom: item.custom.filter((_, i) => i !== k) })} />
            </Card>
          ))}
          <Button kind="line" title="Add your own field" onPress={() => set({ custom: [...item.custom, { label: '', value: '' }] })} />
        </>
      ) : <Button kind="line" title="Show more fields" onPress={() => setAll(true)} />}

      {!!error && <Body bold>{error}</Body>}
      <Button title="Save item" onPress={submit} />
      <Button kind="line" title="Cancel" onPress={() => { item.photos.filter((p) => !original?.photos.includes(p)).forEach(removePhoto); nav.back(); }} />
    </Screen>
  );
}
