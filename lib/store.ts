import type { Bucket, Item, Session, Snapshot } from "./types";

/**
 * Everything the app needs from storage. Today that's this browser. A synced
 * database can replace it later without touching the screens.
 */
export interface Store {
  load(): Promise<Snapshot>;
  putBuckets(buckets: Bucket[]): Promise<void>;
  deleteBucket(id: string): Promise<void>;
  putItems(items: Item[]): Promise<void>;
  deleteItem(id: string): Promise<void>;
  addSession(session: Session): Promise<void>;
  replace(snapshot: Snapshot): Promise<void>;
}

export const STORAGE_KEY = "traction";
const EMPTY: Snapshot = { buckets: [], items: [], sessions: [] };

function merge<T extends { id: string }>(old: T[], next: T[]) {
  const ids = new Set(next.map((n) => n.id));
  return [...old.filter((o) => !ids.has(o.id)), ...next];
}

export function browserStore(): Store {
  const read = (): Snapshot => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...EMPTY, ...JSON.parse(saved) } : EMPTY;
  };
  const write = (s: Snapshot) => localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  const change = async (fn: (s: Snapshot) => Snapshot) => write(fn(read()));
  return {
    load: async () => read(),
    replace: async (s) => write(s),
    putBuckets: (b) => change((s) => ({ ...s, buckets: merge(s.buckets, b) })),
    deleteBucket: (id) => change((s) => withoutBucket(s, id)),
    putItems: (i) => change((s) => ({ ...s, items: merge(s.items, i) })),
    deleteItem: (id) => change((s) => withoutItem(s, id)),
    addSession: (x) => change((s) => ({ ...s, sessions: [...s.sessions, x] })),
  };
}

/** Removing a bucket keeps its items, which become unsorted. */
export const withoutBucket = (s: Snapshot, id: string): Snapshot => ({
  buckets: s.buckets.filter((b) => b.id !== id),
  items: s.items.map((i) => (i.bucket_id === id ? { ...i, bucket_id: null } : i)),
  sessions: s.sessions.map((x) => (x.bucket_id === id ? { ...x, bucket_id: null } : x)),
});

/** Removing an item removes its steps too. */
export const withoutItem = (s: Snapshot, id: string): Snapshot => ({
  ...s,
  items: s.items.filter((i) => i.id !== id && i.parent_id !== id),
});

/** Reads a backup file, or returns null when it isn't one. */
export function readBackup(text: string): Snapshot | null {
  try {
    const s = JSON.parse(text);
    const rows = [s.buckets, s.items, s.sessions];
    if (!rows.every((r) => Array.isArray(r) && r.every((x) => x && typeof x.id === "string"))) return null;
    if (!s.buckets.every((b: Bucket) => typeof b.name === "string")) return null;
    if (!s.items.every((i: Item) => typeof i.title === "string" && typeof i.created_at === "string")) return null;
    return { buckets: s.buckets, items: s.items, sessions: s.sessions };
  } catch {
    return null;
  }
}
