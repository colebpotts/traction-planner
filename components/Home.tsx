"use client";

import { useState, type FormEvent } from "react";
import { duration } from "@/lib/dates";
import { pick } from "@/lib/pick";
import type { Energy, Item } from "@/lib/types";
import { weekSummary } from "@/lib/week";
import { newItem, useApp } from "./AppProvider";
import { TimeBand } from "./Band";
import { Session } from "./Session";
import { Welcome } from "./Welcome";

const ENERGY: [Energy, string][] = [["low", "Low"], ["normal", "Normal"], ["sharp", "Sharp"]];

export function Home() {
  const { status, buckets, items, sessions, now, active, setActive, putItems, setDump } = useApp();
  const [minutes, setMinutes] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [bucketId, setBucketId] = useState<string | null>(null);
  const [energy, setEnergy] = useState<Energy | null>(null);
  const [skip, setSkip] = useState<ReadonlySet<string>>(new Set());
  const [finished, setFinished] = useState<{ text: string; left: number } | null>(null);

  if (status === "loading") return <main className="field" aria-busy="true" />;
  if (status === "error")
    return (
      <main className="field">
        <h1>Your list won&apos;t open</h1>
        <p className="lede">This browser is blocking storage for the page. Turn off private browsing, then reload.</p>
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
          setSkip(new Set());
        }}
      />
    );
  if (!buckets.length) return <Welcome />;

  const bucket = buckets.find((b) => b.id === bucketId) ?? null;
  const start = (item: Item, m: number) =>
    setActive({ itemId: item.id, minutes: m, energy, startedAt: new Date().toISOString() });
  const choose = (m: number) => {
    setMinutes(m);
    setSkip(new Set());
  };
  const step = async (parent: Item, title: string, m: number) => {
    const child = newItem({ title, minutes: m, bucket_id: parent.bucket_id, parent_id: parent.parent_id ?? parent.id });
    const old = parent.parent_id ? [{ ...parent, touched_at: child.created_at }] : [];
    if (await putItems([...old, child])) start(child, m);
  };

  const found = minutes ? pick({ items, buckets, minutes, bucketId: bucket?.id ?? null, energy, now, skip }) : null;
  const week = weekSummary(items, sessions, buckets, now);
  const everywhere = bucket && (
    <button className="link" onClick={() => setBucketId(null)}>Look in every bucket</button>
  );

  return (
    <main className="field">
      {finished && (
        <div className="finished" role="status">
          <p>{finished.text}</p>
          {finished.left >= 5 && (
            <button className="ghost" onClick={() => { choose(finished.left); setFinished(null); }}>
              Use the {finished.left} min left
            </button>
          )}
        </div>
      )}
      <h1>How long have you got?</h1>
      <TimeBand minutes={minutes} onPick={(m) => { choose(m); setTyped(""); }} />
      <form
        className="typed"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          const m = Math.round(Number(typed));
          if (m >= 1 && m <= 600) choose(m);
        }}
      >
        <label htmlFor="typed">Or type it</label>
        <input id="typed" type="number" inputMode="numeric" min={1} max={600} required value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="35" />
        <button className="ghost">Set minutes</button>
      </form>

      {minutes && found && (
        <section className="pick" aria-live="polite">
          {found.kind === "none" ? (
            <>
              <h2>{found.why === "empty" ? `Nothing to do in ${bucket ? bucket.name : "your buckets"} yet` : "That's everything that's ready"}</h2>
              <div className="row">
                {found.why === "seen-all" && <button className="ghost" onClick={() => setSkip(new Set())}>Go through them again</button>}
                {found.why === "empty" && !bucket && <button className="go" onClick={() => setDump("")}>Paste a list</button>}
                {everywhere}
              </div>
            </>
          ) : (
            <Suggestion
              key={found.item.id + found.kind}
              item={found.item}
              parent={items.find((i) => i.id === found.item.parent_id)}
              bucket={buckets.find((b) => b.id === found.item.bucket_id)?.name}
              minutes={minutes}
              reason={found.kind === "item" ? found.reason : null}
              onStart={() => start(found.item, minutes)}
              onStep={(title) => step(found.item, title, minutes)}
              onAnother={() => setSkip(new Set([...skip, found.item.id]))}
              extra={found.kind === "slice" ? everywhere : null}
            />
          )}
        </section>
      )}

      <fieldset className="chips">
        <legend>Bucket</legend>
        <button aria-pressed={!bucket} onClick={() => { setBucketId(null); setSkip(new Set()); }}>Any</button>
        {buckets.map((b) => (
          <button key={b.id} data-color={b.color} aria-pressed={bucket?.id === b.id} onClick={() => { setBucketId(b.id); setSkip(new Set()); }}>
            <i />{b.name}
          </button>
        ))}
      </fieldset>
      <fieldset className="chips">
        <legend>Energy</legend>
        {ENERGY.map(([key, name]) => (
          <button key={key} aria-pressed={energy === key} onClick={() => setEnergy(energy === key ? null : key)}>{name}</button>
        ))}
      </fieldset>

      {(week.done > 0 || week.started > 0) && (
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
  bucket?: string;
  minutes: number;
  reason: string | null;
  onStart: () => void;
  onStep: (title: string) => void;
  onAnother: () => void;
  extra: React.ReactNode;
}) {
  const { item, parent, bucket, minutes, reason } = props;
  const [small, setSmall] = useState(!reason);
  const [title, setTitle] = useState("");
  return (
    <>
      <p className="where">
        {bucket ?? "Unsorted"}
        {parent && `, part of “${parent.title}”`}
      </p>
      <h2>{item.title}</h2>
      <p>{reason ?? `Nothing here fits ${duration(minutes)}, so take a small piece of this one.`}</p>
      {small ? (
        <form className="step" onSubmit={(e) => { e.preventDefault(); if (title.trim()) props.onStep(title.trim()); }}>
          <label htmlFor="step">What&apos;s the first thing you&apos;d physically do?</label>
          <input id="step" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Open the file and fix the first line" maxLength={500} required autoFocus={Boolean(reason)} />
          <div className="row">
            <button className="go">Start</button>
            <button type="button" className="ghost" onClick={props.onAnother}>Another</button>
            {reason && <button type="button" className="link" onClick={() => setSmall(false)}>Keep it whole</button>}
            {props.extra}
          </div>
        </form>
      ) : (
        <div className="row">
          <button className="go" onClick={props.onStart}>Start</button>
          <button className="ghost" onClick={props.onAnother}>Another</button>
          <button className="link" onClick={() => setSmall(true)}>Too big? Make it smaller</button>
        </div>
      )}
    </>
  );
}
