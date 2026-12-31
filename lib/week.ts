import { toDay, weekStart } from "./dates";
import type { Bucket, Item, Session } from "./types";

export function weekSummary(items: Item[], sessions: Session[], buckets: Bucket[], now: string) {
  const from = weekStart(now);
  const done = items.filter((i) => i.done_at && toDay(new Date(i.done_at)) >= from).length;
  const spent = new Map<string, number>();
  let started = 0;
  for (const s of sessions) {
    if (toDay(new Date(s.ended_at)) < from) continue;
    started++;
    if (s.bucket_id) spent.set(s.bucket_id, (spent.get(s.bucket_id) ?? 0) + s.minutes_spent);
  }
  const [id, minutes] = [...spent].sort((a, b) => b[1] - a[1])[0] ?? [];
  const bucket = buckets.find((b) => b.id === id);
  return { done, started, top: bucket && minutes ? { name: bucket.name, minutes } : null };
}
