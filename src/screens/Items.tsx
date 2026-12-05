import React, { useState } from 'react';
import { DATE_LABEL, itemPath, pretty } from '../logic';
import { ItemFilter, useNav } from '../nav';
import { useStore } from '../store';
import { Body, Button, Chip, Chips, Empty, Field, Screen, Title } from '../ui';
import { isExpired, isSoon, ItemRow } from './shared';

const FILTERS: [ItemFilter, string][] = [['all', 'All'], ['soon', 'Due soon'], ['expired', 'Overdue'], ['nowhere', 'No location'], ['recent', 'Added this week'], ['archived', 'Archived']];

export function Items({ filter, setFilter }: { filter: ItemFilter; setFilter: (f: ItemFilter) => void }) {
  const { items, places, boxes, categories } = useStore(); const { open } = useNav();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = items.filter((i) => {
    if (filter === 'archived' ? !i.archived : i.archived) return false;
    if (filter === 'soon' && !isSoon(i)) return false;
    if (filter === 'expired' && !isExpired(i)) return false;
    if (filter === 'nowhere' && (i.placeId || i.boxId)) return false;
    if (filter === 'recent' && Date.now() - i.createdAt > 7 * 864e5) return false;
    if (category && i.categoryId !== category) return false;
    const text = [i.name, i.brand, i.model, i.description, i.tags, i.notes, categories.find((c) => c.id === i.categoryId)?.name,
      ...itemPath(places, boxes, i), ...i.dates.map((d) => `${DATE_LABEL[d.type]} ${pretty(d.due)} ${d.due}`)].join(' ').toLowerCase();
    return words.every((w) => text.includes(w));
  }).sort((a, b) => a.name.localeCompare(b.name));
  const used = categories.filter((c) => items.some((i) => i.categoryId === c.id));
  return (
    <Screen footer={<Button title="Add item" icon="plus" onPress={() => open({ name: 'edit' })} />}>
      <Title>Find anything</Title>
      <Field label="Search" value={query} onChangeText={setQuery} placeholder="Name, room, box, tag or date" />
      <Chips>{FILTERS.map(([id, label]) => <Chip key={id} title={label} on={filter === id} onPress={() => setFilter(id)} />)}</Chips>
      {used.length > 1 && <Chips>{used.map((c) => <Chip key={c.id} title={c.name} on={category === c.id} onPress={() => setCategory(category === c.id ? '' : c.id)} />)}</Chips>}
      {!found.length && <Empty title="No items here" hint={items.length ? 'Try another word or filter.' : 'Add your first item to see it here.'} />}
      {found.length > 0 && <Body muted size={13}>{found.length} found. Swipe a tag right to use one, left to {filter === 'archived' ? 'restore' : 'archive'}.</Body>}
      {found.map((i, n) => <ItemRow key={`${filter}:${category}:${i.id}`} item={i} index={n} />)}
    </Screen>
  );
}
