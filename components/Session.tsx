"use client";

import { useEffect, useState } from "react";
import { dayLabel } from "@/lib/dates";
import { lightestDay } from "@/lib/pick";
import { moveTo } from "@/lib/stage";
import type { Item } from "@/lib/types";
import { newItem, useApp, type Active } from "./AppProvider";

export function Session({ active, item, onEnd }: { active: Active; item: Item; onEnd: (text: string | null, left: number) => void }) {
  const { items, now, finish, putItems, stop, say } = useApp();
  const [clock, setClock] = useState(() => Date.now());
  const [more, setMore] = useState(false);
  const [next, setNext] = useState("");

  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const spent = Math.max(0, clock - Date.parse(active.startedAt)) / 60_000;
  const left = Math.ceil(active.minutes - spent);
  const parent = items.find((i) => i.id === item.parent_id);

  const done = async () => {
    const mins = await finish("done", item);
    await putItems([moveTo(item, "done")]);
    onEnd(`Done: ${item.title}`, mins);
  };
  const keep = async (title: string) => {
    const at = new Date().toISOString();
    await finish("more", item);
    if (!title) await putItems([{ ...item, touched_at: at }]);
    else {
      const step = newItem({ title, bucket_id: item.bucket_id, parent_id: item.parent_id ?? item.id });
      // Finishing a step's session and naming the next one closes the first step.
      await putItems([{ ...item, touched_at: at, done_at: item.parent_id ? at : null }, step]);
    }
    onEnd(title ? `Good progress. Next up: ${title}` : "Good progress. It's still on your board.", 0);
  };
  const later = async () => {
    const day = lightestDay(items, now);
    await finish("not_today", item);
    const moved = { ...moveTo(item, "todo"), planned_on: day, times_moved: item.times_moved + 1 };
    await putItems(parent ? [moved, { ...parent, doing: false }] : [moved]);
    onEnd(null, 0);
    say(`Moved to ${dayLabel(day, now)}`, { label: "Undo", run: () => void putItems(parent ? [item, parent] : [item]) });
  };

  return (
    <main className="now session">
      <div className="progress" aria-hidden="true"><div style={{ width: `${Math.min(1, spent / active.minutes) * 100}%` }} /></div>
      <p className="clock">{left > 1 ? `${left} min left` : left === 1 ? "Last minute" : "Time's up. Keep going if it's flowing."}</p>
      <h1>{item.title}</h1>
      {parent && <p className="why"><i>From “{parent.title}”</i></p>}
      {(item.notes || parent?.notes) && <p className="notes">{item.notes || parent?.notes}</p>}
      {more ? (
        <form className="step" onSubmit={(e) => { e.preventDefault(); void keep(next.trim()); }}>
          <label htmlFor="next">What&apos;s the next small step?</label>
          <input id="next" value={next} onChange={(e) => setNext(e.target.value)} placeholder="Send the draft to one person" maxLength={500} autoFocus />
          <div className="row">
            <button className="go">{next.trim() ? "Save next step" : "Finish without one"}</button>
            <button type="button" className="link" onClick={() => setMore(false)}>Back</button>
          </div>
        </form>
      ) : (
        <>
          <div className="row">
            <button className="go" onClick={() => void done()}>Done</button>
            <button className="plain" onClick={() => setMore(true)}>More to do</button>
            <button className="plain" onClick={() => void later()}>Not today</button>
          </div>
          <button className="link" onClick={async () => { await stop(item); onEnd(null, 0); }}>Stop without saving</button>
        </>
      )}
    </main>
  );
}
