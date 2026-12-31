"use client";

import { useEffect, useRef, useState } from "react";
import { clockFace } from "@/lib/dates";
import type { Item } from "@/lib/types";
import { useApp, type Active } from "./AppProvider";

/** Nothing on screen but the timer and the task, until it's done or closed. */
export function Focus({ active, item }: { active: Active; item: Item }) {
  const { end } = useApp();
  const [clock, setClock] = useState(() => Date.now());
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
    // Counted from the start time, so a reload or a sleeping tab can't throw it off.
    const t = setInterval(() => setClock(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const face = clockFace(active.minutes * 60 - Math.max(0, clock - Date.parse(active.startedAt)) / 1000);
  useEffect(() => {
    const before = document.title;
    document.title = `${face} ${item.title}`;
    return () => { document.title = before; };
  }, [face, item.title]);

  return (
    <main className="focus">
      <button className="close" aria-label="Close the timer" onClick={() => void end(item, false)}>
        <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
      </button>
      <p className="timer" role="timer">{face}</p>
      <h1 ref={heading} tabIndex={-1}>{item.title}</h1>
      <button className="go" onClick={() => void end(item, true)}>Done</button>
    </main>
  );
}
