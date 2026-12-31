"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AddBar } from "./AddBar";
import { useApp } from "./AppProvider";
import { BrainDump } from "./BrainDump";
import { ItemDialog } from "./ItemDialog";

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { status, items, editing, setEditing, dump, setDump, toast, hush, buckets } = useApp();
  const item = items.find((i) => i.id === editing);
  const page = path === "/board" && !(status === "ready" && !buckets.length) ? "board" : "now";
  return (
    <div className="app" data-page={page}>
      <header>
        <Link href="/" className="mark">Traction</Link>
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
      {dump !== null && <BrainDump start={dump} onClose={() => setDump(null)} />}
    </div>
  );
}
