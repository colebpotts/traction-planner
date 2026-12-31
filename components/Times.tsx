"use client";

import { useState } from "react";

const TIMES = [10, 20, 45, 90];

/** The row of times. Whole minutes only, from 1 to 600. */
export function Times({ value, onChange }: { value: number | null; onChange: (minutes: number | null) => void }) {
  const [typed, setTyped] = useState(value && !TIMES.includes(value) ? String(value) : "");
  return (
    <div className="times" role="group" aria-label="Minutes">
      {TIMES.map((m) => (
        <button key={m} type="button" aria-pressed={value === m && !typed} onClick={() => { setTyped(""); onChange(m); }}>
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
            onChange(m >= 1 && m <= 600 ? m : null);
          }}
        />
        <small>other</small>
      </label>
    </div>
  );
}
