// Pure rules: dates, statuses, locations, reminders. No React or Expo imports, so it can be tested with Node.

export type DateType = 'expiry' | 'renewal' | 'warranty' | 'maintenance' | 'subscription' | 'custom';
export type Repeat = 'none' | 'monthly' | 'yearly';
export type ItemDate = { id: string; type: DateType; title: string; due: string; offsets: number[]; repeat: Repeat; anchorDay: number; done: boolean; snoozeUntil?: number };
export type Place = { id: string; name: string; parentId: string | null };
/** A box is movable. It sits either inside another box or in a place. */
export type Box = { id: string; name: string; placeId: string | null; boxId: string | null };
export type Preset = 'document' | 'consumable' | 'device' | 'general';
export type Category = { id: string; name: string; color: string; preset: Preset };
export type Item = {
  id: string; name: string; categoryId: string; description: string; brand: string; model: string;
  quantity: string; unit: string; purchaseDate: string; price: string; documentNumber: string;
  tags: string; notes: string; custom: { label: string; value: string }[]; photos: string[];
  placeId: string | null; boxId: string | null; dates: ItemDate[]; archived: boolean;
  createdAt: number; updatedAt: number; history: { at: number; text: string }[];
};

export const DATE_LABEL: Record<DateType, string> = { expiry: 'Expiry', renewal: 'Renewal', warranty: 'Warranty ends', maintenance: 'Maintenance', subscription: 'Subscription renewal', custom: 'Deadline' };
export const OFFSETS = [90, 60, 30, 15, 10, 7, 5, 3, 1, 0];

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const pad = (n: number) => String(n).padStart(2, '0');
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function fromISO(s: string): Date { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function pretty(s: string) { if (!s) return ''; const d = fromISO(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; }
/** Whole calendar days from today to the date. Uses UTC so clock changes never shift the count. */
export function daysUntil(due: string, now = new Date()) {
  const d = fromISO(due);
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
}
export type Level = 'green' | 'yellow' | 'orange' | 'red';
export const level = (n: number): Level => (n < 0 ? 'red' : n < 7 ? 'orange' : n <= 30 ? 'yellow' : 'green');
export const daysText = (n: number) => (n < 0 ? `${-n} day${n === -1 ? '' : 's'} overdue` : n === 0 ? 'Due today' : n === 1 ? 'Tomorrow' : `${n} days left`);

/** Next occurrence of a repeating date. anchorDay keeps "31st" from drifting to the 28th for good. */
export function nextDue(due: string, repeat: Repeat, anchorDay: number) {
  const d = fromISO(due);
  const months = repeat === 'monthly' ? 1 : repeat === 'yearly' ? 12 : 0;
  if (!months) return due;
  const first = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return toISO(new Date(first.getFullYear(), first.getMonth(), Math.min(anchorDay, last)));
}

function chain<T extends { id: string }>(list: T[], start: string | null, parent: (x: T) => string | null): T[] {
  const out: T[] = []; const seen = new Set<string>();
  let id = start;
  while (id && !seen.has(id)) {
    seen.add(id);
    const node = list.find((x) => x.id === id);
    if (!node) break;
    out.unshift(node); id = parent(node);
  }
  return out;
}
export const placePath = (places: Place[], id: string | null) => chain(places, id, (p) => p.parentId).map((p) => p.name);
export function boxPath(places: Place[], boxes: Box[], id: string | null) {
  const stack = chain(boxes, id, (b) => b.boxId);
  return [...placePath(places, stack[0]?.placeId ?? null), ...stack.map((b) => b.name)];
}
export const itemPath = (places: Place[], boxes: Box[], item: Pick<Item, 'placeId' | 'boxId'>) =>
  item.boxId ? boxPath(places, boxes, item.boxId) : placePath(places, item.placeId);
/** True when putting `box` inside `target` would make a loop. */
export const makesLoop = (boxes: Box[], box: string, target: string) => chain(boxes, target, (b) => b.boxId).some((b) => b.id === box);

/** If every reminder time has already passed but the deadline has not, returns the next reminder hour. */
export function catchUp(due: string, offsets: number[], hour: number, now = new Date()): number | undefined {
  const d = fromISO(due);
  const at = (day: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour).getTime();
  if (!offsets.length || offsets.some((n) => at(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n)) > now.getTime())) return undefined;
  const next = at(now) > now.getTime() ? at(now) : at(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  return next < new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() ? next : undefined;
}

export type Planned = { key: string; itemId: string; title: string; body: string; at: number };
/** Every notification that should be waiting on the phone, soonest first. */
export function plan(items: Item[], hour: number, now = new Date(), limit = 200): Planned[] {
  const out = new Map<string, Planned>();
  for (const item of items) {
    if (item.archived) continue;
    for (const date of item.dates) {
      if (date.done) continue;
      const what = date.type === 'custom' && date.title ? date.title : DATE_LABEL[date.type].toLowerCase();
      let due = date.due;
      // Repeating dates are planned ahead, so reminders continue even if the app stays closed.
      for (let cycle = 0; cycle < (date.repeat === 'none' ? 1 : 4); cycle++) {
        for (const n of date.offsets) {
          const d = fromISO(due);
          const at = new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, hour, 0).getTime();
          if (at <= now.getTime()) continue;
          const key = `${item.id}:${date.id}:${due}:${n}`;
          const when = n === 0 ? 'is today' : n === 1 ? 'is tomorrow' : `is in ${n} days`;
          out.set(key, { key, itemId: item.id, title: item.name, body: `${item.name}: ${what} ${when} (${pretty(due)}).`, at });
        }
        due = nextDue(due, date.repeat, date.anchorDay);
      }
      if (date.snoozeUntil && date.snoozeUntil > now.getTime()) {
        const key = `${item.id}:${date.id}:snooze`;
        out.set(key, { key, itemId: item.id, title: item.name, body: `${item.name}: ${what} on ${pretty(date.due)}.`, at: date.snoozeUntil });
      }
    }
  }
  return [...out.values()].sort((a, b) => a.at - b.at).slice(0, limit);
}

export const emptyItem = (categoryId: string): Item => ({
  id: uid(), name: '', categoryId, description: '', brand: '', model: '', quantity: '1', unit: '', purchaseDate: '', price: '',
  documentNumber: '', tags: '', notes: '', custom: [], photos: [], placeId: null, boxId: null, dates: [], archived: false,
  createdAt: Date.now(), updatedAt: Date.now(), history: [],
});

const C = (id: string, name: string, color: string, preset: Preset): Category => ({ id, name, color, preset });
export const DEFAULT_CATEGORIES: Category[] = [
  C('documents', 'Documents', '#f2ab1d', 'document'), C('food', 'Food & Groceries', '#a9c25a', 'consumable'),
  C('household', 'Household', '#f0876c', 'device'), C('electronics', 'Electronics', '#e9d9a6', 'device'),
  C('medicines', 'Medicines', '#f6f1df', 'consumable'), C('care', 'Personal Care', '#f3a7a0', 'consumable'),
  C('vehicles', 'Vehicles', '#e8701a', 'document'), C('clothing', 'Clothing', '#c9d8a6', 'general'),
  C('appliances', 'Appliances', '#f2c766', 'device'), C('subscriptions', 'Subscriptions', '#e4624c', 'document'),
  C('tools', 'Tools', '#b9a15a', 'device'), C('other', 'Other', '#d8c9c2', 'general'),
];
export const validMobile = (s: string) => /^[6-9]\d{9}$/.test(s);
