"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { duration, today } from "@/lib/dates";
import { slug, type Parsed } from "@/lib/parse";
import { browserStore, STORAGE_KEY, withoutBucket, withoutItem, type Store } from "@/lib/store";
import type { Bucket, Energy, Item, Session, Snapshot } from "@/lib/types";

export interface Active {
  itemId: string;
  minutes: number;
  energy: Energy | null;
  startedAt: string;
}
interface Toast {
  text: string;
  action?: { label: string; run: () => void };
}

const ACTIVE_KEY = "traction-active";
const EMPTY: Snapshot = { buckets: [], items: [], sessions: [] };

let store: Store | null = null;
const getStore = () => (store ??= browserStore());

export const newItem = (over: Partial<Item> & { title: string }): Item => {
  const at = new Date().toISOString();
  return {
    id: crypto.randomUUID(), bucket_id: null, parent_id: null, notes: "", minutes: null, energy: null,
    due_on: null, planned_on: null, times_moved: 0, done_at: null, touched_at: at, created_at: at, ...over,
  };
};

export const newBucket = (name: string, index: number): Bucket => ({
  id: crypto.randomUUID(), name: name.slice(0, 40), goal: "", position: index,
});

function useAppState() {
  const [data, setData] = useState<Snapshot>(EMPTY);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [active, setActiveState] = useState<Active | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  // Filled in by the first load, because pages are built ahead of time.
  const [now, setNow] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [dump, setDump] = useState<string | null>(null);
  /** The task waiting for a time before its timer starts. */
  const [starting, setStarting] = useState<{ id: string; preset: number | null } | null>(null);
  /** What was just finished, and how much of its time was left over. */
  const [finished, setFinished] = useState<{ title: string; left: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const say = useCallback((text: string, action?: Toast["action"]) => {
    clearTimeout(timer.current);
    setToast({ text, action });
    timer.current = setTimeout(() => setToast(null), 7000);
  }, []);
  const hush = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    try {
      const next = await getStore().load();
      const saved = localStorage.getItem(ACTIVE_KEY);
      setNow(today());
      setData(next);
      setActiveState(saved ? JSON.parse(saved) : null);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    // Storage only exists in the browser, so the first read has to wait for it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const fresh = () => {
      if (!document.hidden) void load();
    };
    const other = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === ACTIVE_KEY) void load();
    };
    document.addEventListener("visibilitychange", fresh);
    window.addEventListener("storage", other);
    return () => {
      document.removeEventListener("visibilitychange", fresh);
      window.removeEventListener("storage", other);
    };
  }, [load]);

  /** Shows a change at once, saves it, and goes back to what's saved if that fails. */
  const commit = useCallback(
    async (change: (s: Snapshot) => Snapshot, save: (s: Store) => Promise<void>) => {
      setData(change);
      try {
        await save(getStore());
        return true;
      } catch {
        await load();
        say("That didn't save. This browser's storage may be full or turned off.");
        return false;
      }
    },
    [load, say],
  );

  const putItems = useCallback(
    (items: Item[]) => {
      const ids = new Set(items.map((i) => i.id));
      return commit(
        (s) => ({ ...s, items: [...s.items.filter((i) => !ids.has(i.id)), ...items] }),
        (st) => st.putItems(items),
      );
    },
    [commit],
  );
  const putBuckets = useCallback(
    (buckets: Bucket[]) => {
      const ids = new Set(buckets.map((b) => b.id));
      return commit(
        (s) => ({ ...s, buckets: [...s.buckets.filter((b) => !ids.has(b.id)), ...buckets] }),
        (st) => st.putBuckets(buckets),
      );
    },
    [commit],
  );

  const setActive = useCallback((next: Active | null) => {
    setActiveState(next);
    try {
      if (next) localStorage.setItem(ACTIVE_KEY, JSON.stringify(next));
      else localStorage.removeItem(ACTIVE_KEY);
    } catch {
      // The session still runs; it just won't survive a reload.
    }
  }, []);

  const buckets = useMemo(() => [...data.buckets].sort((a, b) => a.position - b.position), [data.buckets]);
  const { items, sessions } = data;

  return {
    status, buckets, items, sessions, now, active, toast, editing, dump,
    starting, finished, say, hush, setEditing, setDump, setStarting, setFinished, putItems, putBuckets,

    /** Adds parsed lines, making any bucket that a line names and doesn't exist yet. */
    async addParsed(parsed: Parsed[], fallback: string | null) {
      const known = new Map(buckets.map((b) => [slug(b.name), b.id]));
      const made: Bucket[] = [];
      const base = Date.now();
      const next = parsed.map((p, n) => {
        let bucket_id = fallback;
        if (p.bucket) {
          const key = slug(p.bucket);
          if (!known.has(key)) {
            const b = newBucket(p.bucket, buckets.length + made.length);
            made.push(b);
            known.set(key, b.id);
          }
          bucket_id = known.get(key) ?? null;
        }
        const { title, notes, minutes, due_on, planned_on } = p;
        const at = new Date(base + n).toISOString();
        return newItem({ title: title.slice(0, 500), notes, minutes, due_on, planned_on, bucket_id, created_at: at, touched_at: at });
      });
      if (made.length && !(await putBuckets(made))) return null;
      return (await putItems(next)) ? next : null;
    },

    async setDone(item: Item, done: boolean) {
      const at = new Date().toISOString();
      const saved = await putItems([{ ...item, done_at: done ? at : null, touched_at: at }]);
      if (saved) say(done ? "Done" : "Back on your board", { label: "Undo", run: () => void putItems([item]) });
    },

    begin(item: Item, minutes: number, energy: Energy | null) {
      setStarting(null);
      setFinished(null);
      hush();
      setActive({ itemId: item.id, minutes, energy, startedAt: new Date().toISOString() });
    },

    async removeItem(item: Item) {
      const gone = items.filter((i) => i.id === item.id || i.parent_id === item.id);
      if (active && gone.some((i) => i.id === active.itemId)) setActive(null);
      if (await commit((s) => withoutItem(s, item.id), (st) => st.deleteItem(item.id)))
        say("Deleted", { label: "Undo", run: () => void putItems(gone) });
    },

    removeBucket: (id: string) => commit((s) => withoutBucket(s, id), (st) => st.deleteBucket(id)),

    /** Leaves the timer. Closing it keeps the item, and still counts the time. */
    async end(item: Item, done: boolean) {
      if (!active) return;
      const ended = new Date();
      const at = ended.toISOString();
      const spent = Math.max(0, Math.round((ended.getTime() - Date.parse(active.startedAt)) / 60_000));
      setActive(null);
      // Closed straight away, so there's nothing worth keeping.
      if (!done && spent < 1) return;
      const session: Session = {
        id: crypto.randomUUID(), item_id: item.id, bucket_id: item.bucket_id, minutes_planned: active.minutes,
        // A timer left open overnight shouldn't count as ten hours of work.
        minutes_spent: Math.min(spent, active.minutes * 3), energy: active.energy, outcome: done ? "done" : "more",
        started_at: active.startedAt, ended_at: at,
      };
      const saved = await commit((s) => ({ ...s, sessions: [...s.sessions, session] }), (st) => st.addSession(session));
      if (!(await putItems([{ ...item, done_at: done ? at : null, touched_at: at }])) || !saved) return;
      if (done) setFinished({ title: item.title, left: Math.max(0, active.minutes - spent) });
      else say(`${duration(spent)} in. It's still on your board.`, { label: "Add next step", run: () => setEditing(item.parent_id ?? item.id) });
    },

    async restore(next: Snapshot) {
      setActive(null);
      return commit(() => next, (st) => st.replace(next));
    },
  };
}

type App = ReturnType<typeof useAppState>;
const Ctx = createContext<App | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  return <Ctx value={useAppState()}>{children}</Ctx>;
}

export function useApp() {
  const app = useContext(Ctx);
  if (!app) throw new Error("useApp needs AppProvider");
  return app;
}
