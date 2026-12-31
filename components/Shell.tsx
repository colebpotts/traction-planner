"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { fromDay } from "@/lib/dates";
import { AddBar } from "./AddBar";
import { useApp } from "./AppProvider";
import { BrainDump } from "./BrainDump";
import { ItemDialog } from "./ItemDialog";

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { now, items, editing, setEditing, dump, setDump, toast, hush, buckets } = useApp();
  const item = items.find((i) => i.id === editing);
  const date = now && fromDay(now).toLocaleDateString("en-CA", { weekday: "long", month: "long", day: "numeric" });
  return (
    <div className="app">
      <header>
        <Link href="/" className="nameplate">Traction</Link>
        <div className="dateline">
          <time dateTime={now || undefined}>{date}</time>
          <nav aria-label="Main">
            <Link href="/" aria-current={path === "/" ? "page" : undefined}>Now</Link>
            <Link href="/board" aria-current={path === "/board" ? "page" : undefined}>My board</Link>
          </nav>
        </div>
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
      {dump !== null && <BrainDump start={dump} onClose={() => setDump(null)} />}
    </div>
  );
}
