"use client";

import { useState } from "react";
import { COLORS, type Bucket } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Dialog } from "./Dialog";

export function BucketDialog({ bucket, isNew, onClose }: { bucket: Bucket; isNew: boolean; onClose: () => void }) {
  const { buckets, items, putBuckets, removeBucket } = useApp();
  const [draft, setDraft] = useState(bucket);
  const [sure, setSure] = useState(false);
  const at = buckets.findIndex((b) => b.id === bucket.id);
  const count = items.filter((i) => i.bucket_id === bucket.id && !i.done_at).length;

  const swap = (to: number) => {
    const order = [...buckets];
    [order[at], order[to]] = [order[to], order[at]];
    void putBuckets(order.map((b, position) => ({ ...b, position })));
  };
  const save = async () => {
    const name = draft.name.trim();
    if (!name) return;
    const position = buckets.find((b) => b.id === bucket.id)?.position ?? draft.position;
    if (await putBuckets([{ ...draft, name, goal: draft.goal.trim(), position }])) onClose();
  };
  return (
    <Dialog title={isNew ? "New bucket" : "Edit bucket"} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <label>Name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required maxLength={40} /></label>
        <label>What are you pushing towards here? (optional)<input value={draft.goal} onChange={(e) => setDraft({ ...draft, goal: e.target.value })} maxLength={200} placeholder="Lead my own project by summer" /></label>
        <fieldset className="swatches">
          <legend>Colour</legend>
          {COLORS.map((c) => (
            <label key={c} data-color={c}><input type="radio" name="color" checked={draft.color === c} onChange={() => setDraft({ ...draft, color: c })} aria-label={c} /></label>
          ))}
        </fieldset>
        {!isNew && buckets.length > 1 && (
          <div className="row">
            <button type="button" className="ghost" disabled={at <= 0} onClick={() => swap(at - 1)}>Move earlier</button>
            <button type="button" className="ghost" disabled={at === buckets.length - 1} onClick={() => swap(at + 1)}>Move later</button>
          </div>
        )}
        <div className="row">
          <button className="go">Save</button>
          <button type="button" className="link" onClick={onClose}>Cancel</button>
          {!isNew && !sure && <button type="button" className="link end" disabled={buckets.length < 2} onClick={() => (count ? setSure(true) : (onClose(), void removeBucket(bucket.id)))}>Delete</button>}
        </div>
        {sure && (
          <div className="row" role="alert">
            <span>{count === 1 ? "Its 1 item moves" : `Its ${count} items move`} to Unsorted.</span>
            <button type="button" className="ghost" onClick={() => { onClose(); void removeBucket(bucket.id); }}>Delete bucket</button>
          </div>
        )}
      </form>
    </Dialog>
  );
}
