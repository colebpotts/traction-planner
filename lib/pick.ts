import { dayLabel, daysBetween, duration, fromDay, toDay } from "./dates";
import { isQuestion, type Bucket, type Energy, type Item } from "./types";

export interface PickInput {
  items: Item[];
  buckets: Bucket[];
  minutes: number;
  bucketId: string | null;
  energy: Energy | null;
  now: string;
  skip?: ReadonlySet<string>;
}

export type Pick =
  /** Do this. */
  | { kind: "item"; item: Item; reason: string }
  /** Nothing fits, so carve a first step out of this one. */
  | { kind: "slice"; item: Item }
  | { kind: "none"; why: "empty" | "seen-all" };

/** Open items you could actually work on: no questions, no item with open steps, no steps of a finished item. */
export function workable(items: Item[]) {
  const finished = new Set(items.filter((i) => i.done_at).map((i) => i.id));
  const open = items.filter((i) => !i.done_at && !finished.has(i.parent_id ?? ""));
  const parents = new Set(open.map((i) => i.parent_id).filter(Boolean));
  return open.filter((i) => !parents.has(i.id) && !isQuestion(i));
}

function score(item: Item, bucket: Bucket | undefined, now: string, energy: Energy | null, minutes?: number) {
  let s = 0;
  if (item.due_on) {
    const d = daysBetween(now, item.due_on);
    s += d < 0 ? 100 : d === 0 ? 90 : d <= 2 ? 60 : d <= 7 ? 30 : d <= 30 ? 10 : 0;
  }
  if (item.planned_on && item.planned_on <= now) s += 40;
  if (bucket?.goal) s += 20;
  if (energy && item.energy) {
    if (energy === item.energy) s += 15;
    else if (energy === "low" && item.energy === "sharp") s -= 25;
  }
  if (minutes) s += item.minutes ? 10 * Math.min(1, item.minutes / minutes) : -5;
  s += 8 * item.times_moved;
  s += Math.min(10, Math.max(0, daysBetween(toDay(new Date(item.touched_at)), now)) / 3);
  return s;
}

/** Most important first, with open questions last. Used for the board's top three. */
export function rank(items: Item[], buckets: Bucket[], now: string) {
  const by = new Map(buckets.map((b) => [b.id, b]));
  const key = (i: Item) => score(i, by.get(i.bucket_id ?? ""), now, null);
  return [...items].sort(
    (a, b) =>
      Number(isQuestion(a)) - Number(isQuestion(b)) || key(b) - key(a) || a.created_at.localeCompare(b.created_at),
  );
}

function reasonFor(item: Item, bucket: Bucket | undefined, input: PickInput, started: boolean) {
  const { now, minutes, energy } = input;
  if (item.due_on) {
    const d = daysBetween(now, item.due_on);
    if (d < 0) return `It was due ${dayLabel(item.due_on, now)}.`;
    if (d <= 7) return `It's due ${dayLabel(item.due_on, now)}.`;
  }
  if (started) return "You've already started this one.";
  if (item.planned_on === now) return "You planned it for today.";
  if (bucket?.goal) return `It moves you towards “${bucket.goal}”.`;
  if (!item.minutes) return `It has no time set, so give it ${duration(minutes)} and see how far you get.`;
  if (energy && energy === item.energy)
    return `It fits, and it suits ${energy === "sharp" ? "a sharp" : `a ${energy}-energy`} moment.`;
  return `It takes about ${duration(item.minutes)}, so it fits.`;
}

export function pick(input: PickInput): Pick {
  const { items, buckets, minutes, bucketId, energy, now, skip } = input;
  const by = new Map(buckets.map((b) => [b.id, b]));
  const doing = new Set(items.filter((i) => i.doing).map((i) => i.id));
  const started = (i: Item) => doing.has(i.id) || doing.has(i.parent_id ?? "");
  const inBucket = workable(items).filter((i) => !bucketId || i.bucket_id === bucketId);
  if (!inBucket.length) return { kind: "none", why: "empty" };

  const left = inBucket.filter((i) => !skip?.has(i.id));
  if (!left.length) return { kind: "none", why: "seen-all" };

  // Something planned for a later day waits, unless its deadline is close.
  const ready = left.filter((i) => !i.planned_on || i.planned_on <= now || (i.due_on && daysBetween(now, i.due_on) <= 1));
  const pool = ready.length ? ready : left;

  const best = (list: Item[]) =>
    [...list].sort((a, b) => {
      // Finishing something beats starting something else.
      const total = (i: Item) => score(i, by.get(i.bucket_id ?? ""), now, energy, minutes) + (started(i) ? 35 : 0);
      return total(b) - total(a) || a.created_at.localeCompare(b.created_at);
    })[0];

  const fits = pool.filter((i) => !i.minutes || i.minutes <= minutes);
  if (fits.length) {
    const item = best(fits);
    return { kind: "item", item, reason: reasonFor(item, by.get(item.bucket_id ?? ""), input, started(item)) };
  }
  return { kind: "slice", item: best(pool) };
}

/** The day in the next week with the least planned on it, starting tomorrow. */
export function lightestDay(items: Item[], now: string) {
  const start = fromDay(now);
  const days = Array.from({ length: 7 }, (_, n) =>
    toDay(new Date(start.getFullYear(), start.getMonth(), start.getDate() + n + 1)),
  );
  const load = (day: string) =>
    items.filter((i) => !i.done_at && i.planned_on === day).reduce((sum, i) => sum + (i.minutes ?? 30), 0);
  return days.reduce((a, b) => (load(b) < load(a) ? b : a));
}
