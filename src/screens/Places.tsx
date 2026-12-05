import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { buzz, Enter, spring } from '../motion';
import { useNav } from '../nav';
import { Box, boxPath, makesLoop, Place, placePath, uid } from '../logic';
import { useStore } from '../store';
import { Body, Button, Chip, Field, Icon, Press, Screen, Sheet, Title } from '../ui';
import { useTheme } from '../theme';
import { ItemRow } from './shared';

type Node = { kind: 'places'; node: Place } | { kind: 'boxes'; node: Box };
type Mode = { type: 'view' | 'rename' | 'move'; target: Node } | { type: 'new'; kind: 'places' | 'boxes'; parent: Node | null };

function Turn({ open, children }: { open: boolean; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => { spring(v, open ? 1 : 0).start(); }, [open, v]);
  return <Animated.View style={{ transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) }] }}>{children}</Animated.View>;
}

export function Places() {
  const { places, boxes, items, save, remove } = useStore(); const t = useTheme();
  const [mode, setMode] = useState<Mode | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [shut, setShut] = useState<string[]>([]);
  const [moved, setMoved] = useState(0);
  const { toast } = useNav();
  const close = () => { setMode(null); setName(''); setError(''); };
  const go = (m: Mode, text = '') => { setMode(m); setName(text); setError(''); };

  const itemsIn = (n: Node) => items.filter((i) => !i.archived && (n.kind === 'places' ? i.placeId === n.node.id : i.boxId === n.node.id));

  const childrenOf = (n: Node): Node[] => [
    ...(n.kind === 'places' ? places.filter((p) => p.parentId === n.node.id).map((p): Node => ({ kind: 'places', node: p })) : []),
    ...boxes.filter((b) => (n.kind === 'places' ? b.placeId === n.node.id : b.boxId === n.node.id)).map((b): Node => ({ kind: 'boxes', node: b })),
  ];

  const row = (n: Node, depth: number): React.ReactNode => {
    const inside = childrenOf(n);
    const open = !shut.includes(n.node.id);
    const box = n.kind === 'boxes' ? n.node : null;
    return (
      // A moved box gets a new key, so it slides into its new home.
      <View key={`${n.node.id}:${box?.placeId}:${box?.boxId}`} style={{ gap: 8 }}>
        <Enter index={depth * 2} x={box && moved ? 60 : -20} y={0}>
          <View style={{ marginLeft: depth * 18, flexDirection: 'row', alignItems: 'center', borderRadius: box ? 6 : 12, borderTopWidth: box ? 7 : 1.5, borderWidth: 1.5, borderColor: box ? t.marigold : t.line, backgroundColor: t.surface }}>
            <View style={{ flex: 1 }}>
              <Press label={n.node.name} onPress={() => go({ type: 'view', target: n })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
                <Icon name={box ? 'package-variant-closed' : 'door'} color={box ? t.tomato : t.ink} />
                <View style={{ flex: 1 }}><Body bold>{n.node.name}</Body></View>
                <Body muted size={13}>{itemsIn(n).length || ''}</Body>
              </Press>
            </View>
            {inside.length > 0 && (
              <Pressable accessibilityRole="button" accessibilityLabel={`${open ? 'Close' : 'Open'} ${n.node.name}`} hitSlop={8} style={{ padding: 12 }}
                onPress={() => { buzz(); setShut(open ? [...shut, n.node.id] : shut.filter((x) => x !== n.node.id)); }}>
                <Turn open={open}><Icon name="chevron-right" /></Turn>
              </Pressable>
            )}
          </View>
        </Enter>
        {open && inside.map((child) => row(child, depth + 1))}
      </View>
    );
  };

  const create = () => {
    if (mode?.type !== 'new' || !name.trim()) return setError('Type a name.');
    const parent = mode.parent;
    if (mode.kind === 'places') save('places', { id: uid(), name: name.trim(), parentId: parent?.node.id ?? null });
    else save('boxes', { id: uid(), name: name.trim(), placeId: parent?.kind === 'places' ? parent.node.id : null, boxId: parent?.kind === 'boxes' ? parent.node.id : null });
    close();
  };
  const rename = (n: Node) => {
    if (!name.trim()) return setError('Type a name.');
    if (n.kind === 'places') save('places', { ...n.node, name: name.trim() }); else save('boxes', { ...n.node, name: name.trim() });
    close();
  };
  const destroy = (n: Node) => {
    const used = itemsIn(n).length || items.some((i) => (n.kind === 'places' ? i.placeId : i.boxId) === n.node.id)
      || boxes.some((b) => (n.kind === 'places' ? b.placeId : b.boxId) === n.node.id) || (n.kind === 'places' && places.some((p) => p.parentId === n.node.id));
    if (used) return setError('Move or delete what is inside first (archived items count too).');
    remove(n.kind, n.node.id); close();
  };

  const moveBox = (box: Box, to: { placeId: string | null; boxId: string | null }, where: string) => {
    setMoved(moved + 1); setShut([]); buzz(true);
    save('boxes', { ...box, ...to });
    toast(`${box.name} moved to ${where}. Everything inside went with it.`, () => save('boxes', box));
    close();
  };

  const orphans = boxes.filter((b) => !b.placeId && !b.boxId);
  const target = mode && mode.type !== 'new' ? mode.target : null;

  return (
    <Screen>
      <Title>Places and boxes</Title>
      <Body muted>Rooms and shelves stay put. Boxes can be moved, and everything inside moves with them.</Body>
      {places.filter((p) => !p.parentId).map((p) => row({ kind: 'places', node: p }, 0))}
      {orphans.map((b) => row({ kind: 'boxes', node: b }, 0))}
      <Button kind="line" icon="plus" title="Add a top-level place" onPress={() => go({ type: 'new', kind: 'places', parent: null })} />

      <Sheet visible={mode?.type === 'view'} title={target?.node.name ?? ''} onClose={close}>
        {target && <>
          <Body muted>{(target.kind === 'places' ? placePath(places, target.node.id) : boxPath(places, boxes, target.node.id)).join(' › ')}</Body>
          {itemsIn(target).map((i) => <ItemRow key={i.id} item={i} onOpen={close} />)}
          {target.kind === 'places' && <Button kind="line" title="Add a place inside" onPress={() => go({ type: 'new', kind: 'places', parent: target })} />}
          <Button kind="line" title="Add a box inside" onPress={() => go({ type: 'new', kind: 'boxes', parent: target })} />
          {target.kind === 'boxes' && <Button title="Move this box" onPress={() => go({ type: 'move', target })} />}
          <Button kind="line" title="Rename" onPress={() => go({ type: 'rename', target }, target.node.name)} />
          <Button kind="danger" title="Delete" onPress={() => destroy(target)} />
          {!!error && <Body bold>{error}</Body>}
        </>}
      </Sheet>

      <Sheet visible={mode?.type === 'new' || mode?.type === 'rename'} onClose={close}
        title={mode?.type === 'rename' ? 'Rename' : mode?.type === 'new' && mode.kind === 'boxes' ? 'New box' : 'New place'}>
        <Field label="Name" value={name} onChangeText={setName} autoFocus error={error} placeholder="Bedroom, Top shelf, Papers box" />
        <Button title="Save" onPress={() => (mode?.type === 'rename' ? rename(mode.target) : create())} />
      </Sheet>

      <Sheet visible={mode?.type === 'move'} title="Move box to" onClose={close}>
        {mode?.type === 'move' && mode.target.kind === 'boxes' && (() => {
          const box = mode.target.node;
          return <>
            {places.map((p) => <Chip key={p.id} title={placePath(places, p.id).join(' › ')} on={box.placeId === p.id} onPress={() => moveBox(box, { placeId: p.id, boxId: null }, p.name)} />)}
            {boxes.filter((b) => !makesLoop(boxes, box.id, b.id)).map((b) => <Chip key={b.id} title={`${boxPath(places, boxes, b.id).join(' › ')} (box)`} on={box.boxId === b.id} onPress={() => moveBox(box, { placeId: null, boxId: b.id }, b.name)} />)}
          </>;
        })()}
      </Sheet>
    </Screen>
  );
}
