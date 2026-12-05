import React, { useState } from 'react';
import { View } from 'react-native';
import { boxPath, placePath } from '../logic';
import { useStore } from '../store';
import { Body, Button, Chip, Path, Sheet } from '../ui';

export type Spot = { placeId: string | null; boxId: string | null };

export function LocationPicker({ label, value, onChange }: { label: string; value: Spot; onChange: (s: Spot) => void }) {
  const { places, boxes } = useStore();
  const [open, setOpen] = useState(false);
  const pick = (s: Spot) => { onChange(s); setOpen(false); };
  const parts = value.boxId ? boxPath(places, boxes, value.boxId) : placePath(places, value.placeId);
  const options = [
    ...places.map((p) => ({ key: p.id, text: placePath(places, p.id).join(' › '), spot: { placeId: p.id, boxId: null }, on: value.placeId === p.id })),
    ...boxes.map((b) => ({ key: b.id, text: `${boxPath(places, boxes, b.id).join(' › ')} (box)`, spot: { placeId: null, boxId: b.id }, on: value.boxId === b.id })),
  ].sort((a, b) => a.text.localeCompare(b.text));
  return (
    <View style={{ gap: 6 }}>
      <Body bold size={14}>{label}</Body>
      <Path parts={parts} />
      <Button kind="line" icon="map-marker" title="Choose location" onPress={() => setOpen(true)} />
      <Sheet visible={open} title="Where is it?" onClose={() => setOpen(false)}>
        {options.map((o) => <Chip key={o.key} title={o.text} on={o.on} onPress={() => pick(o.spot)} />)}
        <Chip title="No location" onPress={() => pick({ placeId: null, boxId: null })} />
        <Body muted size={13}>Add rooms, shelves and boxes in the Places tab.</Body>
      </Sheet>
    </View>
  );
}
