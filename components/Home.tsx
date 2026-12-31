"use client";

import { useState, type ReactNode } from "react";
import { dayLabel, duration } from "@/lib/dates";
import { lightestDay, pick } from "@/lib/pick";
import type { Energy, Item } from "@/lib/types";
import { weekSummary } from "@/lib/week";
import { newItem, useApp } from "./AppProvider";
import { Times } from "./Times";
import { Welcome } from "./Welcome";

export function Home() {
  const { status, buckets, items, sessions, now, finished, begin, putItems, say, setDump, setFinished } = useApp();
  const [minutes, setMinutes] = useState<number | null>(null);
  const [seed, setSeed] = useState(0);
  const [bucketId, setBucketId] = useState<string | null>(null);
  const [energy, setEnergy] = useState<Energy | null>(null);
  const [skip, setSkip] = useState<ReadonlySet<string>>(new Set());

  if (status === "loading") return <main className="now" aria-busy="true" />;
  if (status === "error")
    return (
      <main className="now">
        <h1>Your list won&apos;t open</h1>
        <p>This browser is blocking storage for the page. Turn off private browsing, then reload.</p>
      </main>
    );

  if (!buckets.length) return <Welcome />;

  const bucket = buckets.find((b) => b.id === bucketId) ?? null;
  const choose = (m: number | null) => {
    setMinutes(m);
    setSkip(new Set());
  };
  /** Starts the timer, and leaves this page fresh for afterwards. */
  const start = (item: Item, m: number) => {
    begin(item, m, energy);
    choose(null);
    setSeed(seed + 1);
  };
  const look = (id: string | null) => {
    setBucketId(id);
    setSkip(new Set());
  };
  const step = async (parent: Item, title: string, m: number) => {
    const child = newItem({ title, minutes: m, bucket_id: parent.bucket_id, parent_id: parent.parent_id ?? parent.id });
    if (await putItems([child])) start(child, m);
  };
  const later = async (item: Item) => {
    const day = lightestDay(items, now);
    setSkip(new Set([...skip, item.id]));
    if (await putItems([{ ...item, planned_on: day, times_moved: item.times_moved + 1, touched_at: new Date().toISOString() }]))
      say(`Moved to ${dayLabel(day, now)}`, { label: "Undo", run: () => void putItems([item]) });
  };

  const found = minutes ? pick({ items, buckets, minutes, bucketId: bucket?.id ?? null, energy, now, skip }) : null;
  const week = weekSummary(items, sessions, buckets, now);
  const everywhere = bucket && <button className="link" onClick={() => look(null)}>Look in every bucket</button>;

  return (
    <main className="now">
      {finished && (
        <div className="finished" role="status">
          <p>Done: {finished.title}</p>
          {finished.left >= 5 && (
            <button className="link" onClick={() => { choose(finished.left); setSeed(seed + 1); setFinished(null); }}>
              Use the {finished.left} min left
            </button>
          )}
        </div>
      )}
      <h1>How long have you got?</h1>
      <Times key={seed} value={minutes} onChange={choose} />
      <p className="terms">
        Look in{" "}
        <select aria-label="Bucket" value={bucket?.id ?? ""} onChange={(e) => look(e.target.value || null)}>
          <option value="">every bucket</option>
          {buckets.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>{" "}
        for{" "}
        <select aria-label="Energy" value={energy ?? ""} onChange={(e) => setEnergy((e.target.value || null) as Energy | null)}>
          <option value="">any energy</option>
          <option value="low">low energy</option>
          <option value="normal">normal energy</option>
          <option value="sharp">a sharp mind</option>
        </select>
      </p>

      {minutes && found && (
        <article aria-live="polite">
          {found.kind === "none" ? (
            <>
              <p className="label">{bucket?.name ?? "Every bucket"}</p>
              <h2>{found.why === "empty" ? `Nothing to do in ${bucket ? bucket.name : "your buckets"} yet` : "That's everything that's ready"}</h2>
              <div className="row">
                {found.why === "seen-all" && <button className="plain" onClick={() => setSkip(new Set())}>Go through them again</button>}
                {found.why === "empty" && !bucket && <button className="go" onClick={() => setDump("")}>Paste a list</button>}
                {everywhere}
              </div>
            </>
          ) : (
            <Suggestion
              key={found.item.id + found.kind}
              item={found.item}
              parent={items.find((i) => i.id === found.item.parent_id)}
              bucket={buckets.find((b) => b.id === found.item.bucket_id)?.name ?? "No bucket"}
              minutes={minutes}
              reason={found.kind === "item" ? found.reason : null}
              onStart={() => start(found.item, minutes)}
              onLater={() => void later(found.item)}
              onStep={(title) => void step(found.item, title, minutes)}
              onAnother={() => setSkip(new Set([...skip, found.item.id]))}
              extra={found.kind === "slice" ? everywhere : null}
            />
          )}
        </article>
      )}

      {!minutes && (week.done > 0 || week.started > 0) && (
        <p className="week">
          This week: {week.done} done{week.top && `, ${duration(week.top.minutes)} on ${week.top.name}`}
        </p>
      )}
    </main>
  );
}

function Suggestion(props: {
  item: Item;
  parent?: Item;
  bucket: string;
  minutes: number;
  reason: string | null;
  onStart: () => void;
  onStep: (title: string) => void;
  onAnother: () => void;
  onLater: () => void;
  extra: ReactNode;
}) {
  const { item, parent, bucket, minutes, reason } = props;
  const [small, setSmall] = useState(!reason);
  const [title, setTitle] = useState("");
  return (
    <>
      <p className="label">{bucket}</p>
      <h2>{item.title}</h2>
      <p className="why">
        {reason ?? `Nothing here fits ${duration(minutes)}, so take a small piece of this one.`}
        {parent && ` From “${parent.title}”.`}
      </p>
      {small ? (
        <form className="step" onSubmit={(e) => { e.preventDefault(); if (title.trim()) props.onStep(title.trim()); }}>
          <label htmlFor="step">What&apos;s the first thing you&apos;d physically do?</label>
          <input id="step" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Open the file and fix the first line" maxLength={500} required autoFocus={Boolean(reason)} />
          <div className="row">
            <button className="go">Start</button>
            <button type="button" className="link" onClick={props.onAnother}>Another</button>
            {reason && <button type="button" className="link" onClick={() => setSmall(false)}>Keep it whole</button>}
            {props.extra}
          </div>
        </form>
      ) : (
        <div className="row">
          <button className="go" onClick={props.onStart}>Start</button>
          <button className="link" onClick={props.onAnother}>Another</button>
          <button className="link" onClick={props.onLater}>Not today</button>
          <button className="link" onClick={() => setSmall(true)}>Make it smaller</button>
        </div>
      )}
    </>
  );
}
