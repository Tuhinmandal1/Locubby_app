import React from 'react';
import { Image, Pressable, View } from 'react-native';
import { DATE_LABEL, daysUntil, Item, itemPath, pretty } from '../logic';
import { Enter, Hang, Swipe } from '../motion';
import { useNav } from '../nav';
import { useStore } from '../store';
import { Body, DuePill, Path, Title } from '../ui';
import { useTheme } from '../theme';

export const soonest = (item: Item) => item.dates.filter((d) => !d.done).sort((a, b) => a.due.localeCompare(b.due))[0];
export const isExpired = (item: Item) => item.dates.some((d) => !d.done && daysUntil(d.due) < 0);
export const isSoon = (item: Item) => item.dates.some((d) => { const n = daysUntil(d.due); return !d.done && n >= 0 && n <= 30; });

/** An item as a hanging tag. Swipe right to use one, left to archive. */
export function ItemRow({ item, index = 0, onOpen }: { item: Item; index?: number; onOpen?: () => void }) {
  const { places, boxes, categories, save } = useStore(); const { open, toast } = useNav(); const t = useTheme();
  const category = categories.find((c) => c.id === item.categoryId);
  const date = soonest(item);
  const change = (patch: Partial<Item>, text: string) => {
    save('items', { ...item, ...patch, updatedAt: Date.now(), history: [...item.history, { at: Date.now(), text }] });
    toast(`${item.name}: ${text.toLowerCase()}`, () => save('items', item));
  };
  const qty = Number(item.quantity) || 0;
  const useOne = () => (category?.preset === 'document' ? open({ name: 'item', id: item.id }) : qty > 0 ? change({ quantity: String(qty - 1) }, 'Used one') : toast(`${item.name} is already at zero`));
  return (
    <Enter index={index}>
      <Swipe right={{ label: category?.preset === 'document' ? 'Open' : 'Use one', color: '#566a1e', run: useOne }}
        left={{ label: item.archived ? 'Restore' : 'Archive', color: '#9d2b2f', run: () => change({ archived: !item.archived }, item.archived ? 'Restored' : 'Archived') }}>
        <Pressable accessibilityRole="button" accessibilityLabel={item.name} onPress={() => { onOpen?.(); open({ name: 'item', id: item.id }); }}>
          <Hang color={category?.color ?? t.marigold} index={index} nudge={item.quantity}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1, gap: 3 }}>
                <Title size={17}>{item.name}</Title>
                <Path parts={itemPath(places, boxes, item)} />
                {date && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><DuePill due={date.due} /><Body muted size={12.5}>{DATE_LABEL[date.type]} {pretty(date.due)}</Body></View>}
              </View>
              {item.photos[0] && <Image source={{ uri: item.photos[0] }} style={{ width: 56, height: 56, borderRadius: 8 }} />}
            </View>
          </Hang>
        </Pressable>
      </Swipe>
    </Enter>
  );
}
