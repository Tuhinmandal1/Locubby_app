// Everything is stored in a SQLite file on the phone. Nothing is sent anywhere.
import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('locubby.db');
db.execSync('CREATE TABLE IF NOT EXISTS rows (kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (kind, id))');

export function readAll<T>(kind: string): T[] {
  return db.getAllSync<{ data: string }>('SELECT data FROM rows WHERE kind = ?', kind).map((r) => JSON.parse(r.data) as T);
}
export type Write = { kind: string; id: string; data: unknown | null };
export function write(changes: Write[]) {
  db.withTransactionSync(() => {
    for (const c of changes) {
      if (c.data === null) db.runSync('DELETE FROM rows WHERE kind = ? AND id = ?', c.kind, c.id);
      else db.runSync('INSERT OR REPLACE INTO rows (kind, id, data) VALUES (?, ?, ?)', c.kind, c.id, JSON.stringify(c.data));
    }
  });
}
