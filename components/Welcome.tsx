"use client";

import { useState } from "react";
import { slug } from "@/lib/parse";
import { newBucket, useApp } from "./AppProvider";

const IDEAS = ["Career", "Admin", "Personal", "Home", "Health", "Projects"];

export function Welcome() {
  const { putBuckets, setDump } = useApp();
  const [names, setNames] = useState(["Career", "Admin", "Personal"]);
  const [own, setOwn] = useState("");
  const has = (n: string) => names.some((x) => slug(x) === slug(n));
  const toggle = (n: string) => setNames(has(n) ? names.filter((x) => slug(x) !== slug(n)) : [...names, n]);

  const open = async () => {
    if (await putBuckets(names.map((n, i) => newBucket(n, i)))) setDump("");
  };

  return (
    <main className="now welcome">
      <h1>Everything in one place, one easy thing to start</h1>
      <p className="why">Pick a few buckets for the parts of your life. You can change them any time.</p>
      <div className="picks">
        {[...IDEAS, ...names.filter((n) => !IDEAS.includes(n))].map((n) => (
          <button key={n} aria-pressed={has(n)} onClick={() => toggle(n)}>{n}</button>
        ))}
      </div>
      <form className="inline" onSubmit={(e) => { e.preventDefault(); const n = own.trim(); if (n && slug(n) && !has(n)) setNames([...names, n]); setOwn(""); }}>
        <label htmlFor="own" className="hidden">Your own bucket</label>
        <input id="own" value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Your own, like Side business" maxLength={40} required />
        <button className="plain">Add bucket</button>
      </form>
      <div className="row">
        <button className="go" disabled={!names.length} onClick={() => void open()}>Next: empty your head</button>
        <button className="link" onClick={() => setDump("")}>I have a list with headings</button>
      </div>
    </main>
  );
}
