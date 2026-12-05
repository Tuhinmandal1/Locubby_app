// Browser stand-in, used only for previewing the screens.
export type Write = { kind: string; id: string; data: unknown | null };
const load = (): Record<string, Record<string, unknown>> => JSON.parse(localStorage.getItem('locubby') || '{}');
export function readAll<T>(kind: string): T[] { return Object.values(load()[kind] || {}) as T[]; }
export function write(changes: Write[]) {
  const all = load();
  for (const c of changes) { all[c.kind] ||= {}; if (c.data === null) delete all[c.kind][c.id]; else all[c.kind][c.id] = c.data; }
  localStorage.setItem('locubby', JSON.stringify(all));
}
