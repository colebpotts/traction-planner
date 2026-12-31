/** Days are plain "YYYY-MM-DD" strings in the person's own time zone. */
export const toDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const today = () => toDay(new Date());

export function fromDay(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(day: string, n: number) {
  const d = fromDay(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
}

export const daysBetween = (from: string, to: string) =>
  Math.round((fromDay(to).getTime() - fromDay(from).getTime()) / 86_400_000);

export function dayLabel(day: string, now: string) {
  const n = daysBetween(now, day);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  const d = fromDay(day);
  if (n > 1 && n < 7) return d.toLocaleDateString("en-CA", { weekday: "long" });
  const sameYear = d.getFullYear() === fromDay(now).getFullYear();
  return d.toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

/** Weeks start on Monday. */
export function weekStart(day: string) {
  return addDays(day, -((fromDay(day).getDay() + 6) % 7));
}

export function duration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Seconds left as "12:05", and "+0:30" once time has run out. */
export function clockFace(secondsLeft: number) {
  const s = Math.ceil(secondsLeft);
  const n = Math.abs(s);
  return `${s < 0 ? "+" : ""}${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
}
