"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { dayLabel, duration } from "@/lib/dates";
import { parseLine, parseList } from "@/lib/parse";
import { nextStep, rank } from "@/lib/pick";
import { readBackup } from "@/lib/store";
import { isQuestion, type Bucket, type Item, type Snapshot } from "@/lib/types";
import { newBucket, useApp } from "./AppProvider";
import { BucketDialog } from "./BucketDialog";
import { Dialog } from "./Dialog";
import { Welcome } from "./Welcome";

const TOP = 5;

export function Board() {
  const { status, buckets, items, now, finished, setFinished, setDump, setDone, setStarting } = useApp();
  const [edit, setEdit] = useState<{ bucket: Bucket; isNew: boolean } | null>(null);
  /** While picking, tapping an item starts it instead of opening it. */
  const [picking, setPicking] = useState<{ preset: number | null } | null>(null);

  if (status !== "ready")
    return (
      <main className="board" aria-busy={status === "loading"}>
        {status === "error" && <p>This browser is blocking storage for the page. Turn off private browsing, then reload.</p>}
      </main>
    );
  if (!buckets.length) return <Welcome />;

  const open = items.filter((i) => !i.done_at && !i.parent_id);
  const known = new Set(buckets.map((b) => b.id));
  const loose = open.filter((i) => !known.has(i.bucket_id ?? ""));
  const done = items.filter((i) => i.done_at).sort((a, b) => b.done_at!.localeCompare(a.done_at!)).slice(0, 20);

  const choose = picking
    ? (item: Item) => {
        setStarting({ id: (nextStep(items, item) ?? item).id, preset: picking.preset });
        setPicking(null);
      }
    : undefined;

  return (
    <main className="board" data-picking={Boolean(picking)}>
      {finished && !picking && (
        <div className="finished" role="status">
          <p>Done: {finished.title}</p>
          {finished.left >= 5 && open.length > 0 && (
            <button className="link" onClick={() => { setPicking({ preset: finished.left }); setFinished(null); }}>
              Use the {finished.left} min left
            </button>
          )}
        </div>
      )}
      <div className="head">
        <h1>{picking ? "Pick a task" : "My board"}</h1>
        {picking ? (
          <button className="link" onClick={() => setPicking(null)}>Cancel</button>
        ) : (
          <div className="row">
            {open.length > 0 && <button className="go" onClick={() => setPicking({ preset: null })}>Get started</button>}
            <button className="link" onClick={() => setDump("")}>Paste a list</button>
            <button className="link" onClick={() => setEdit({ bucket: newBucket("", buckets.length), isNew: true })}>New bucket</button>
          </div>
        )}
      </div>

      <div className="columns">
        {buckets.map((b) => (
          <Column key={b.id} id={b.id} name={b.name} goal={b.goal} items={rank(open.filter((i) => i.bucket_id === b.id), buckets, now)} onEdit={() => setEdit({ bucket: b, isNew: false })} onPick={choose} />
        ))}
        {loose.length > 0 && <Column id={null} name="No bucket" goal="" items={rank(loose, buckets, now)} onPick={choose} />}
      </div>

      {!picking && done.length > 0 && (
        <details>
          <summary className="label">Finished</summary>
          <ul>
            {done.map((i) => (
              <li key={i.id}>
                <span>{i.title}</span>
                <button className="link" onClick={() => void setDone(i, false)}>Put back</button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {!picking && <Backup />}
      {edit && <BucketDialog key={edit.bucket.id} {...edit} onClose={() => setEdit(null)} />}
    </main>
  );
}

function Column({ id, name, goal, items, onEdit, onPick }: { id: string | null; name: string; goal: string; items: Item[]; onEdit?: () => void; onPick?: (item: Item) => void }) {
  const { now, addParsed } = useApp();
  const [all, setAll] = useState(false);
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  /** What was here when adding began. Anything newer slides in, and is never tucked behind "more". */
  const [before, setBefore] = useState<ReadonlySet<string> | null>(null);
  const fresh = (i: Item) => before !== null && !before.has(i.id);
  const short = items.filter((i, n) => n < TOP || fresh(i));
  const rest = items.length - short.length;
  const line = useRef<HTMLFormElement>(null);

  // Keeps the typing line above the bar at the bottom, once a new row has slid in.
  useEffect(() => {
    if (!adding) return;
    const t = setTimeout(() => line.current?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" }), 290);
    return () => clearTimeout(t);
  }, [adding, items.length]);

  /** Adds under this column and stays open for the next one. */
  const add = async () => {
    const parsed = parseLine(text, now);
    if (!parsed.title) return;
    setText("");
    if (!(await addParsed([parsed], id))) setText(text);
  };
  return (
    <section className="column" aria-label={name}>
      <div className="top">
        <h2>{name}</h2>
        {onEdit && !onPick && <button aria-label={`Edit ${name}`} onClick={onEdit}>Edit</button>}
      </div>
      {goal && <p className="goal">{goal}</p>}
      {items.length ? (
        <ul>{(all ? items : short).map((i) => <Row key={i.id} item={i} fresh={fresh(i)} onPick={onPick} />)}</ul>
      ) : (
        !adding && <p className="goal">Nothing here yet.</p>
      )}
      {rest > 0 && <button className="more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `${rest} more`}</button>}
      {adding && !onPick && (
        <form ref={line} className="newrow" onSubmit={(e) => { e.preventDefault(); void add(); }}>
          <i aria-hidden="true" />
          <input
            aria-label={`New item in ${name}`}
            placeholder="New item"
            enterKeyHint="done"
            autoFocus
            maxLength={500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Escape") return;
              setText("");
              setAdding(false);
            }}
            onBlur={() => { void add(); setAdding(false); }}
            onPaste={(e) => {
              const lines = parseList(e.clipboardData.getData("text"), now);
              if (lines.length < 2) return;
              e.preventDefault();
              void addParsed(lines, id);
            }}
          />
        </form>
      )}
      {!adding && !onPick && <button className="add" aria-label={`Add item to ${name}`} onClick={() => { setBefore(new Set(items.map((i) => i.id))); setAdding(true); }}><span aria-hidden="true">+</span>Add item</button>}
    </section>
  );
}

function Row({ item, fresh, onPick }: { item: Item; fresh: boolean; onPick?: (item: Item) => void }) {
  const { items, now, setDone, setEditing } = useApp();
  const next = nextStep(items, item);
  const facts = [
    isQuestion(item) && "Open question",
    item.minutes && duration(item.minutes),
    item.due_on && `${item.due_on < now ? "Was due" : "Due"} ${dayLabel(item.due_on, now)}`,
    item.planned_on && item.planned_on >= now && `Planned ${dayLabel(item.planned_on, now)}`,
  ].filter(Boolean) as string[];
  return (
    <li data-fresh={fresh || undefined}>
      {!onPick && <button className="tick" aria-label={`Mark done: ${item.title}`} onClick={() => void setDone(item, true)}><i /></button>}
      <button className="open" onClick={() => (onPick ? onPick(item) : setEditing(item.id))}>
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
