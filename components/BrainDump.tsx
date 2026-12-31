"use client";

import { useState } from "react";
import { dayLabel, duration } from "@/lib/dates";
import { parseList } from "@/lib/parse";
import { useApp } from "./AppProvider";
import { Dialog } from "./Dialog";

export function BrainDump({ start, onClose }: { start: string; onClose: () => void }) {
  const { buckets, now, addParsed, say } = useApp();
  const [text, setText] = useState(start);
  const [bucketId, setBucketId] = useState(buckets[0]?.id ?? "");
  const found = parseList(text, now);
  const loose = found.some((p) => !p.bucket);

  const add = async () => {
    if (await addParsed(found, bucketId || null)) {
      say(found.length === 1 ? "Added 1 item" : `Added ${found.length} items`);
      onClose();
    }
  };
  return (
    <Dialog title="Empty your head" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (found.length) void add(); }}>
        <label htmlFor="dump">One thing per line. You can end a line with a time or date, like “Call the bank 10 min by Friday”. A line like “Admin:” puts what follows in that bucket.</label>
        <textarea id="dump" rows={9} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Admin:\nRenew passport 45 min by Feb 1\nCall the bank 10 min\n\nCareer:\nUpdate resume"} />
        {loose && buckets.length > 0 && (
          <label>
            Put lines without a heading in
            <select value={bucketId} onChange={(e) => setBucketId(e.target.value)}>
              {buckets.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
        )}
        {found.length > 0 && (
          <ul className="preview" aria-label="What will be added">
            {found.map((p, n) => (
              <li key={n}>
                <span>{p.title}</span>
                <small>
                  {[p.bucket, p.minutes && duration(p.minutes), p.due_on && `due ${dayLabel(p.due_on, now)}`, p.planned_on && dayLabel(p.planned_on, now)].filter(Boolean).join(", ")}
                </small>
              </li>
            ))}
          </ul>
        )}
        <div className="row">
          <button className="go" disabled={!found.length}>{found.length ? `Add ${found.length}` : "Add"}</button>
          <button type="button" className="link" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Dialog>
  );
}
