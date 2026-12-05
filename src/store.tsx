import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { readAll, write, Write } from './db';
import { Box, Category, DEFAULT_CATEGORIES, Item, Place, plan, uid } from './logic';
import * as reminders from './reminders';
import { removePhoto } from './photos';

export type Settings = { id: 'settings'; mobile: string; hour: number };
export type Data = { items: Item[]; places: Place[]; boxes: Box[]; categories: Category[]; settings: Settings };
const LISTS = ['items', 'places', 'boxes', 'categories'] as const;

function load(): Data {
  let categories = readAll<Category>('categories');
  if (!categories.length) {
    categories = DEFAULT_CATEGORIES;
    write(categories.map((c) => ({ kind: 'categories', id: c.id, data: c })));
  }
  let places = readAll<Place>('places');
  if (!places.length) {
    const home = { id: uid(), name: 'Home', parentId: null };
    places = [home];
    write([{ kind: 'places', id: home.id, data: home }]);
  }
  return {
    categories, places, items: readAll<Item>('items'), boxes: readAll<Box>('boxes'),
    settings: readAll<Settings>('settings')[0] ?? { id: 'settings', mobile: '', hour: 9 },
  };
}

type Store = Data & {
  save: <K extends (typeof LISTS)[number]>(kind: K, value: Data[K][number]) => void;
  remove: (kind: (typeof LISTS)[number], id: string) => void;
  setSettings: (s: Partial<Settings>) => void;
  eraseAll: () => void;
};
const Ctx = createContext<Store>(null!);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Data>(load);
  const ref = useRef(data);

  const commit = useCallback((next: Data, changes: Write[]) => { write(changes); ref.current = next; setData(next); }, []);

  const save: Store['save'] = useCallback((kind, value) => {
    const list = ref.current[kind] as { id: string }[];
    const next = list.some((x) => x.id === value.id) ? list.map((x) => (x.id === value.id ? value : x)) : [...list, value];
    commit({ ...ref.current, [kind]: next }, [{ kind, id: value.id, data: value }]);
  }, [commit]);

  const remove: Store['remove'] = useCallback((kind, id) => {
    if (kind === 'items') ref.current.items.find((i) => i.id === id)?.photos.forEach(removePhoto);
    const list = ref.current[kind] as { id: string }[];
    commit({ ...ref.current, [kind]: list.filter((x) => x.id !== id) }, [{ kind, id, data: null }]);
  }, [commit]);

  const setSettings: Store['setSettings'] = useCallback((s) => {
    const settings = { ...ref.current.settings, ...s };
    commit({ ...ref.current, settings }, [{ kind: 'settings', id: 'settings', data: settings }]);
  }, [commit]);

  const eraseAll = useCallback(() => {
    ref.current.items.forEach((i) => i.photos.forEach(removePhoto));
    write([...LISTS.flatMap((kind) => ref.current[kind].map((x) => ({ kind, id: x.id, data: null }))), { kind: 'settings', id: 'settings', data: null }]);
    const fresh = load(); ref.current = fresh; setData(fresh);
  }, []);

  // Keep the phone's scheduled reminders in step with the data, and refresh them when the app is reopened.
  useEffect(() => { reminders.schedule(plan(data.items, data.settings.hour)); }, [data.items, data.settings.hour]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') reminders.schedule(plan(ref.current.items, ref.current.settings.hour)); });
    return () => sub.remove();
  }, []);

  return <Ctx.Provider value={{ ...data, save, remove, setSettings, eraseAll }}>{children}</Ctx.Provider>;
}
