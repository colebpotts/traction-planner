"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { fromDay } from "@/lib/dates";
import { AddBar } from "./AddBar";
import { useApp } from "./AppProvider";
import { BrainDump } from "./BrainDump";
import { Focus } from "./Focus";
import { ItemDialog } from "./ItemDialog";
import { TimerDialog } from "./TimerDialog";

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { now, items, editing, setEditing, dump, setDump, active, starting, setStarting, toast, hush, buckets } = useApp();
  const item = items.find((i) => i.id === editing);
  const waiting = items.find((i) => i.id === starting?.id);
  const current = items.find((i) => i.id === active?.itemId && !i.done_at);
  const timing = active && current;
  const date = now && fromDay(now).toLocaleDateString("en-CA", { weekday: "long", month: "long", day: "numeric" });
  return (
    <>
      {timing && <Focus key={active.startedAt} active={active} item={current} />}
      <div className="app" hidden={Boolean(timing)}>
        <header>
          <Link href="/" className="mark">Traction</Link>
          <time dateTime={now || undefined}>{date}</time>
          <nav aria-label="Main">
            <Link href="/" aria-current={path === "/" ? "page" : undefined}>Now</Link>
            <Link href="/board" aria-current={path === "/board" ? "page" : undefined}>My board</Link>
          </nav>
        </header>
        {children}
        {buckets.length > 0 && <AddBar />}
        {toast && (
          <div className="toast" role="status">
            {toast.text}
            {toast.action && (
              <button onClick={() => { hush(); toast.action?.run(); }}>{toast.action.label}</button>
            )}
          </div>
        )}
        {item && <ItemDialog key={item.id} item={item} onClose={() => setEditing(null)} />}
        {waiting && <TimerDialog key={waiting.id} item={waiting} preset={starting?.preset ?? null} onClose={() => setStarting(null)} />}
        {dump !== null && <BrainDump start={dump} onClose={() => setDump(null)} />}
      </div>
    </>
  );
}
