"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { moveTo, STAGES, stageOf, type Stage } from "@/lib/stage";
import type { Energy, Item } from "@/lib/types";
import { newItem, useApp } from "./AppProvider";
import { Dialog } from "./Dialog";

export function ItemDialog({ item, onClose }: { item: Item; onClose: () => void }) {
  const { buckets, items, putItems, removeItem, begin } = useApp();
  const router = useRouter();
  const [draft, setDraft] = useState(item);
  const [stage, setStage] = useState<Stage>(stageOf(item));
  const [step, setStep] = useState("");
  const set = (over: Partial<Item>) => setDraft((d) => ({ ...d, ...over }));
  const steps = items.filter((i) => i.parent_id === item.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const parent = items.find((i) => i.id === item.parent_id);

  const save = async () => {
    const title = draft.title.trim();
    if (!title) return null;
    // Take the live row for anything this form doesn't edit.
    const { notes, bucket_id, minutes, energy, due_on, planned_on } = draft;
    const next = moveTo({ ...item, title, notes: notes.trim(), bucket_id, minutes, energy, due_on, planned_on }, stage);
    const moved = steps.filter((s) => s.bucket_id !== bucket_id).map((s) => ({ ...s, bucket_id }));
    return (await putItems([next, ...moved])) ? next : null;
  };
  const addStep = async () => {
    const title = step.trim();
    if (!title) return;
    setStep("");
    await putItems([newItem({ title, parent_id: item.id, bucket_id: item.bucket_id })]);
  };

  return (
    <Dialog title={parent ? "Edit step" : "Edit item"} onClose={onClose}>
      {parent && <p>Part of “{parent.title}”</p>}
      <form id="item" onSubmit={async (e) => { e.preventDefault(); if (await save()) onClose(); }}>
        <label>To do<input value={draft.title} onChange={(e) => set({ title: e.target.value })} required maxLength={500} /></label>
        <label>Notes<textarea rows={3} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} /></label>
        <div className="grid">
          <label>Bucket
            <select value={draft.bucket_id ?? ""} disabled={Boolean(parent)} onChange={(e) => set({ bucket_id: e.target.value || null })}>
              <option value="">Unsorted</option>
              {buckets.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label>Column
            <select value={stage} onChange={(e) => setStage(e.target.value as Stage)}>
              {STAGES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label>Minutes<input type="number" inputMode="numeric" min={1} max={1440} value={draft.minutes ?? ""} onChange={(e) => set({ minutes: e.target.value ? Math.round(Number(e.target.value)) : null })} /></label>
          <label>Due<input type="date" value={draft.due_on ?? ""} onChange={(e) => set({ due_on: e.target.value || null })} /></label>
          <label>Planned day<input type="date" value={draft.planned_on ?? ""} onChange={(e) => set({ planned_on: e.target.value || null })} /></label>
          <label>Energy it needs
            <select value={draft.energy ?? ""} onChange={(e) => set({ energy: (e.target.value || null) as Energy | null })}>
              <option value="">Not set</option><option value="low">Low</option><option value="normal">Normal</option><option value="sharp">Sharp</option>
            </select>
          </label>
        </div>
      </form>
      {!parent && (
        <section className="steps">
          <h3>Small steps</h3>
          {steps.length > 0 && (
            <ul>
              {steps.map((s) => (
                <li key={s.id}>
                  <label className="check"><input type="checkbox" checked={Boolean(s.done_at)} onChange={(e) => void putItems([moveTo(s, e.target.checked ? "done" : "todo")])} /><span>{s.title}</span></label>
                </li>
              ))}
            </ul>
          )}
          <form className="inline" onSubmit={(e) => { e.preventDefault(); void addStep(); }}>
            <input aria-label="New step" value={step} onChange={(e) => setStep(e.target.value)} placeholder="A 10-minute step" maxLength={500} />
            <button className="plain">Add step</button>
          </form>
        </section>
      )}
      <div className="row">
        <button className="go" form="item">Save</button>
        <button
          className="plain"
          onClick={async () => {
            const saved = await save();
            if (!saved) return;
            await begin({ ...saved, done_at: null }, draft.minutes ?? 20, null);
            onClose();
            router.push("/");
          }}
        >
          Start now
        </button>
        <button className="link end" onClick={() => { onClose(); void removeItem(item); }}>Delete</button>
      </div>
    </Dialog>
  );
}
