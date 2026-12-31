"use client";

import { useState } from "react";
import type { Item } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Dialog } from "./Dialog";
import { Times } from "./Times";

/** The step between choosing a task and the full-screen timer. */
export function TimerDialog({ item, preset, onClose }: { item: Item; preset: number | null; onClose: () => void }) {
  const { items, begin } = useApp();
  const [minutes, setMinutes] = useState(preset ?? item.minutes);
  const parent = items.find((i) => i.id === item.parent_id);
  return (
    <Dialog title="Set a timer" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (minutes) begin(item, minutes, null); }}>
        <div>
          <p className="task">{item.title}</p>
          {parent && <p className="from">Next step of “{parent.title}”</p>}
        </div>
        <Times value={minutes} onChange={setMinutes} />
        <div className="row">
          <button className="go" disabled={!minutes}>Start timer</button>
          <button type="button" className="link" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Dialog>
  );
}
