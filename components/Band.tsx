"use client";

export const STOPS = [10, 20, 45, 90];
const EDGE = [0, 21, 43, 69, 100];

/** Where a number of minutes falls along the band, as a percentage. */
function along(minutes: number) {
  const at = [0, ...STOPS];
  if (minutes >= at[at.length - 1]) return 100;
  const n = at.findIndex((v) => v > minutes);
  return EDGE[n - 1] + ((minutes - at[n - 1]) / (at[n] - at[n - 1])) * (EDGE[n] - EDGE[n - 1]);
}

export function TimeBand({ minutes, onPick }: { minutes: number | null; onPick: (m: number) => void }) {
  return (
    <div className="band" role="group" aria-label="Minutes you have">
      <div className="tread" style={{ width: `${minutes ? along(minutes) : 0}%` }} />
      {STOPS.map((m, n) => (
        <button
          key={m}
          style={{ width: `${EDGE[n + 1] - EDGE[n]}%` }}
          data-on={minutes !== null && minutes >= m}
          aria-pressed={minutes === m}
          onClick={() => onPick(m)}
        >
          <b>{m}</b> min
        </button>
      ))}
    </div>
  );
}

export function ProgressBand({ part }: { part: number }) {
  return (
    <div className="band progress" aria-hidden="true">
      <div className="tread" style={{ width: `${Math.min(1, part) * 100}%` }} />
    </div>
  );
}
