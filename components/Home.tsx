"use client";

import { useState, type ReactNode } from "react";
import { duration } from "@/lib/dates";
import { pick } from "@/lib/pick";
import type { Energy, Item } from "@/lib/types";
import { weekSummary } from "@/lib/week";
import { newItem, useApp } from "./AppProvider";
import { Session } from "./Session";
import { Welcome } from "./Welcome";

const TIMES = [10, 20, 45, 90];

export function Home() {
  const { status, buckets, items, sessions, now, active, begin, putItems, setDump } = useApp();
  const [minutes, setMinutes] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [bucketId, setBucketId] = useState<string | null>(null);
  const [energy, setEnergy] = useState<Energy | null>(null);
  const [skip, setSkip] = useState<ReadonlySet<string>>(new Set());
  const [finished, setFinished] = useState<{ text: string; left: number } | null>(null);

  if (status === "loading") return <main className="now" aria-busy="true" />;
  if (status === "error")
    return (
      <main className="now">
        <h1>Your list won&apos;t open</h1>
        <p>This browser is blocking storage for the page. Turn off private browsing, then reload.</p>
      </main>
    );

  const current = active && items.find((i) => i.id === active.itemId && !i.done_at);
  if (active && current)
    return (
      <Session
        key={active.startedAt}
        active={active}
        item={current}
        onEnd={(text, left) => {
          setFinished(text ? { text, left } : null);
          setMinutes(null);
          setTyped("");
          setSkip(new Set());
        }}
      />
    );
  if (!buckets.length) return <Welcome />;

  const bucket = buckets.find((b) => b.id === bucketId) ?? null;
  const choose = (m: number) => {
    setMinutes(m);
    setSkip(new Set());
  };
  const look = (id: string | null) => {
    setBucketId(id);
    setSkip(new Set());
  };
  const step = async (parent: Item, title: string, m: number) => {
    const child = newItem({ title, minutes: m, bucket_id: parent.bucket_id, parent_id: parent.parent_id ?? parent.id });
    if (await putItems([child])) begin(child, m, energy);
  };

  const found = minutes ? pick({ items, buckets, minutes, bucketId: bucket?.id ?? null, energy, now, skip }) : null;
  const week = weekSummary(items, sessions, buckets, now);
  const everywhere = bucket && <button className="link" onClick={() => look(null)}>Look in every bucket</button>;

  return (
    <main className="now">
      {finished && (
        <div className="finished" role="status">
          <p>{finished.text}</p>
          {finished.left >= 5 && (
            <button className="link" onClick={() => { choose(finished.left); setTyped(String(finished.left)); setFinished(null); }}>
              Use the {finished.left} min left
            </button>
          )}
        </div>
      )}
      <h1>How long have you got?</h1>
      <div className="times" role="group" aria-label="Minutes you have">
        {TIMES.map((m) => (
          <button key={m} aria-pressed={minutes === m && !typed} onClick={() => { choose(m); setTyped(""); }}>
            {m}<small>min</small>
          </button>
        ))}
        <label data-on={Boolean(typed)}>
          <input
            type="number" inputMode="numeric" min={1} max={600} placeholder="–" value={typed}
            aria-label="Another number of minutes"
            onChange={(e) => {
              setTyped(e.target.value);
              const m = Math.round(Number(e.target.value));
              if (m >= 1 && m <= 600) choose(m);
              else setMinutes(null);
            }}
          />
          <small>other</small>
        </label>
      </div>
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
              onStart={() => begin(found.item, minutes, energy)}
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
          <button className="link" onClick={() => setSmall(true)}>Make it smaller</button>
        </div>
      )}
    </>
  );
}
