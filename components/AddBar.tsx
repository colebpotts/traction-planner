"use client";

import { useState } from "react";
import { dayLabel, duration } from "@/lib/dates";
import { parseLine } from "@/lib/parse";
import { useApp } from "./AppProvider";

export function AddBar() {
  const { buckets, now, addParsed, setDump, setEditing, say } = useApp();
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  const bucketId = buckets.some((b) => b.id === chosen) ? chosen : buckets[0].id;

  const add = async () => {
    const line = parseLine(text, now);
    if (!line.title) return;
    setText("");
    const made = await addParsed([line], bucketId);
    if (!made) return setText(text);
    const [item] = made;
    const facts = [
      item.minutes && duration(item.minutes),
      item.due_on && `due ${dayLabel(item.due_on, now)}`,
      item.planned_on && `planned for ${dayLabel(item.planned_on, now)}`,
    ].filter(Boolean);
    say(facts.length ? `Added: ${facts.join(", ")}` : "Added", { label: "Edit", run: () => setEditing(item.id) });
  };

  return (
    <form className="addbar" onSubmit={(e) => { e.preventDefault(); void add(); }}>
      <input
        aria-label="Add something to do"
        placeholder="Add something"
        value={text}
        maxLength={500}
        onChange={(e) => setText(e.target.value)}
        onPaste={(e) => {
          const pasted = e.clipboardData.getData("text");
          if (!/\n\s*\S/.test(pasted.trim())) return;
          e.preventDefault();
          setDump(pasted);
        }}
      />
      <select aria-label="Bucket" value={bucketId ?? ""} onChange={(e) => setChosen(e.target.value)}>
        {buckets.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
      <button className="go">Add</button>
    </form>
  );
}
