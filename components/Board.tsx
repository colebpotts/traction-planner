"use client";

import { useState, type ChangeEvent } from "react";
import { dayLabel, duration } from "@/lib/dates";
import { rank } from "@/lib/pick";
import { readBackup } from "@/lib/store";
import { isQuestion, type Bucket, type Item, type Snapshot } from "@/lib/types";
import { newBucket, useApp } from "./AppProvider";
import { BucketDialog } from "./BucketDialog";
import { Dialog } from "./Dialog";
import { Welcome } from "./Welcome";

const TOP = 3;

export function Board() {
  const { status, buckets, items, now, setDump, setDone } = useApp();
  const [edit, setEdit] = useState<{ bucket: Bucket; isNew: boolean } | null>(null);
  if (status !== "ready") return <main className="board" aria-busy={status === "loading"}>{status === "error" && <p>This browser is blocking storage for the page. Turn off private browsing, then reload.</p>}</main>;
  if (!buckets.length) return <Welcome />;

  const open = items.filter((i) => !i.done_at && !i.parent_id);
  const loose = open.filter((i) => !buckets.some((b) => b.id === i.bucket_id));
  const finished = items.filter((i) => i.done_at).sort((a, b) => b.done_at!.localeCompare(a.done_at!)).slice(0, 20);

  return (
    <main className="board">
      <div className="head">
        <h1>My board</h1>
        <button className="ghost" onClick={() => setDump("")}>Paste a list</button>
        <button className="ghost" onClick={() => setEdit({ bucket: newBucket("", buckets.length), isNew: true })}>New bucket</button>
      </div>
      <div className="columns">
        {buckets.map((b) => (
          <Column key={b.id} name={b.name} goal={b.goal} color={b.color} items={rank(open.filter((i) => i.bucket_id === b.id), buckets, now)} onEdit={() => setEdit({ bucket: b, isNew: false })} />
        ))}
        {loose.length > 0 && <Column name="Unsorted" goal="" color="slate" items={rank(loose, buckets, now)} />}
      </div>
      {finished.length > 0 && (
        <details className="finished-list">
          <summary>Finished</summary>
          <ul>
            {finished.map((i) => (
              <li key={i.id}><span>{i.title}</span><button className="link" onClick={() => void setDone(i, false)}>Put back</button></li>
            ))}
          </ul>
        </details>
      )}
      <Backup />
      {edit && <BucketDialog key={edit.bucket.id} {...edit} onClose={() => setEdit(null)} />}
    </main>
  );
}

function Column({ name, goal, color, items, onEdit }: { name: string; goal: string; color: string; items: Item[]; onEdit?: () => void }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, TOP);
  const rest = items.length - TOP;
  return (
    <section className="column" data-color={color} aria-label={name}>
      <div className="top">
        <h2>{name}</h2>
        {onEdit && <button className="link" aria-label={`Edit ${name}`} onClick={onEdit}>Edit</button>}
      </div>
      {goal && <p className="goal">{goal}</p>}
      {items.length ? <ul>{shown.map((i) => <Row key={i.id} item={i} />)}</ul> : <p className="empty">Nothing here. Enjoy it.</p>}
      {rest > 0 && <button className="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show the top 3" : `${rest} more`}</button>}
    </section>
  );
}

function Row({ item }: { item: Item }) {
  const { items, now, setDone, setEditing } = useApp();
  const next = items.filter((i) => i.parent_id === item.id && !i.done_at).sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
  const facts = [
    isQuestion(item) && "Open question",
    item.minutes && duration(item.minutes),
    item.due_on && (item.due_on < now ? `Was due ${dayLabel(item.due_on, now)}` : `Due ${dayLabel(item.due_on, now)}`),
    item.planned_on && item.planned_on >= now && `Planned ${dayLabel(item.planned_on, now)}`,
  ].filter(Boolean) as string[];
  return (
    <li>
      <button className="tick" aria-label={`Mark done: ${item.title}`} onClick={() => void setDone(item, true)}><i /></button>
      <button className="title" onClick={() => setEditing(item.id)}>
        <span>{item.title}</span>
        {next && <small>Next: {next.title}</small>}
        {facts.length > 0 && <small className="facts">{facts.map((f) => <em key={f}>{f}</em>)}</small>}
      </button>
    </li>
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
        <button className="ghost" onClick={download}>Save a backup</button>
        <label className="ghost file">Restore a backup<input type="file" accept="application/json,.json" onChange={(e) => void choose(e)} /></label>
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
