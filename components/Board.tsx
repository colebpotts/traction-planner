"use client";

import { DndContext, DragOverlay, MouseSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { useState, type ChangeEvent } from "react";
import { dayLabel, duration } from "@/lib/dates";
import { rank } from "@/lib/pick";
import { STAGES, stageOf, type Stage } from "@/lib/stage";
import { readBackup } from "@/lib/store";
import { isQuestion, type Bucket, type Item, type Snapshot } from "@/lib/types";
import { newBucket, useApp } from "./AppProvider";
import { BucketDialog } from "./BucketDialog";
import { Dialog } from "./Dialog";
import { Welcome } from "./Welcome";

const TOP = 5;
const EMPTY: Record<Stage, string> = {
  todo: "Nothing waiting.",
  doing: "Drag something here, or press Start on Now.",
  done: "Finished work lands here.",
};

export function Board() {
  const { status, buckets, items, now, setDump, move } = useApp();
  const [filter, setFilter] = useState("all");
  const [edit, setEdit] = useState<{ bucket: Bucket; isNew: boolean } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  // On a phone, a short hold picks a card up, so swiping still scrolls.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );

  if (status !== "ready")
    return (
      <main className="board" aria-busy={status === "loading"}>
        {status === "error" && <p>This browser is blocking storage for the page. Turn off private browsing, then reload.</p>}
      </main>
    );
  if (!buckets.length) return <Welcome />;

  const known = new Set(buckets.map((b) => b.id));
  const roots = items.filter((i) => !i.parent_id);
  const loose = roots.some((i) => !known.has(i.bucket_id ?? ""));
  const bucket = buckets.find((b) => b.id === filter);
  const view = bucket || (filter === "none" && loose) ? filter : "all";
  const shown = roots.filter((i) => view === "all" || (view === "none" ? !known.has(i.bucket_id ?? "") : i.bucket_id === view));
  const held = items.find((i) => i.id === dragging);

  const inStage = (stage: Stage) => {
    const list = shown.filter((i) => stageOf(i) === stage);
    return stage === "done" ? list.sort((a, b) => b.done_at!.localeCompare(a.done_at!)) : rank(list, buckets, now);
  };

  return (
    <main className="board">
      <h1 className="hidden">My board</h1>
      <div className="filters">
        <div className="sections" role="group" aria-label="Show">
          {[{ id: "all", name: "Everything" }, ...buckets, ...(loose ? [{ id: "none", name: "No bucket" }] : [])].map((b) => (
            <button key={b.id} aria-pressed={view === b.id} onClick={() => setFilter(b.id)}>{b.name}</button>
          ))}
        </div>
        <div className="tools">
          {bucket?.goal && <p><i>{bucket.goal}</i></p>}
          {bucket && <button className="link" onClick={() => setEdit({ bucket, isNew: false })}>Edit {bucket.name}</button>}
          <button className="link" onClick={() => setEdit({ bucket: newBucket("", buckets.length), isNew: true })}>New bucket</button>
          <button className="link" onClick={() => setDump("")}>Paste a list</button>
        </div>
      </div>

      <DndContext
        id="board"
        sensors={sensors}
        onDragStart={(e) => setDragging(String(e.active.id))}
        onDragCancel={() => setDragging(null)}
        onDragEnd={(e) => {
          setDragging(null);
          const item = items.find((i) => i.id === e.active.id);
          const stage = e.over?.id as Stage | undefined;
          if (item && stage && stageOf(item) !== stage) void move(item, stage);
        }}
      >
        <div className="kanban" data-dragging={Boolean(dragging)}>
          {STAGES.map((s) => (
            <Column key={s.id + view} stage={s.id} name={s.name} items={inStage(s.id)} showBucket={view === "all"} />
          ))}
        </div>
        <DragOverlay dropAnimation={null}>{held && <div className="card held"><Face item={held} showBucket={view === "all"} /></div>}</DragOverlay>
      </DndContext>

      <Backup />
      {edit && <BucketDialog key={edit.bucket.id} {...edit} onClose={() => setEdit(null)} />}
    </main>
  );
}

function Column({ stage, name, items, showBucket }: { stage: Stage; name: string; items: Item[]; showBucket: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const [all, setAll] = useState(false);
  const rest = items.length - TOP;
  return (
    <section ref={setNodeRef} className="column" data-over={isOver} aria-label={name}>
      <h2>{name}</h2>
      {items.length ? (
        <ul>{(all ? items : items.slice(0, TOP)).map((i) => <Card key={i.id} item={i} showBucket={showBucket} />)}</ul>
      ) : (
        <p className="empty">{EMPTY[stage]}</p>
      )}
      {rest > 0 && <button className="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? `Show the first ${TOP}` : `${rest} more`}</button>}
    </section>
  );
}

function Card({ item, showBucket }: { item: Item; showBucket: boolean }) {
  const { move, setEditing } = useApp();
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: item.id });
  return (
    <li ref={setNodeRef} className="card" data-moving={isDragging} {...listeners}>
      <button className="tick" role="checkbox" aria-checked={Boolean(item.done_at)} aria-label={`Done: ${item.title}`} onClick={() => void move(item, item.done_at ? "todo" : "done")}><i /></button>
      <button className="open" onClick={() => setEditing(item.id)}><Face item={item} showBucket={showBucket} /></button>
    </li>
  );
}

function Face({ item, showBucket }: { item: Item; showBucket: boolean }) {
  const { items, buckets, now } = useApp();
  const bucket = buckets.find((b) => b.id === item.bucket_id)?.name;
  const next = items.filter((i) => i.parent_id === item.id && !i.done_at).sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
  const facts = item.done_at
    ? [showBucket && bucket]
    : [
        showBucket && bucket,
        isQuestion(item) && "open question",
        item.minutes && duration(item.minutes),
        item.due_on && `${item.due_on < now ? "was due" : "due"} ${dayLabel(item.due_on, now)}`,
        item.planned_on && item.planned_on >= now && `planned ${dayLabel(item.planned_on, now)}`,
      ];
  const line = facts.filter(Boolean).join(", ");
  return (
    <>
      <b>{item.title}</b>
      {next && !item.done_at && <span>Next: {next.title}</span>}
      {line && <small>{line}</small>}
    </>
  );
}

function Backup() {
  const { buckets, items, sessions, restore, say, now } = useApp();
  const [pending, setPending] = useState<Snapshot | null>(null);

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ buckets, items, sessions }, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `traction-backup-${now}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const found = readBackup(await file.text());
    if (found) setPending(found);
    else say("That file isn't a Traction backup.");
  };
  return (
    <footer className="backup">
      <p>Your list is saved in this browser only. Clearing its data erases the list, so keep a backup.</p>
      <div className="row">
        <button className="link" onClick={download}>Save a backup</button>
        <label className="link file">Restore a backup<input type="file" accept="application/json,.json" onChange={(e) => void choose(e)} /></label>
      </div>
      {pending && (
        <Dialog title="Restore this backup?" onClose={() => setPending(null)}>
          <p>It has {pending.items.filter((i) => !i.done_at).length} open items in {pending.buckets.length} buckets. It replaces everything on this board.</p>
          <div className="row">
            <button className="go" onClick={async () => { const next = pending; setPending(null); if (await restore(next)) say("Backup restored"); }}>Restore backup</button>
            <button className="link" onClick={() => setPending(null)}>Cancel</button>
          </div>
        </Dialog>
      )}
    </footer>
  );
}
