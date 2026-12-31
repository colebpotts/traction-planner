import { addDays, fromDay, toDay } from "./dates";

export interface Parsed {
  title: string;
  notes: string;
  minutes: number | null;
  due_on: string | null;
  planned_on: string | null;
  /** Bucket name as typed, or null when none was given. */
  bucket: string | null;
}

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const DAY =
  "(?:today|tomorrow|(?:next\\s+)?(?:sun|mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?)(?:day)?|\\d{4}-\\d{2}-\\d{2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?)";
const DUE = new RegExp(`[\\s,(]+(?:by|due(?:\\s+(?:by|on))?)\\s+(${DAY})\\)?$`, "i");
const PLANNED = /[\s,(]+(?:on\s+)?(today|tomorrow)\)?$/i;
const TIME = /[\s,(~]+(?:for\s+|about\s+)?(\d+(?:\.\d+)?)\s*(m|mins?|minutes?|h|hrs?|hours?)\)?$/i;
const TAG = /\s+#([\p{L}\d_-]+)$/u;

export function parseDay(text: string, now: string): string | null {
  const t = text.trim().toLowerCase();
  if (t === "today") return now;
  if (t === "tomorrow") return addDays(now, 1);
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return toDay(fromDay(t)) === t ? t : null;

  const word = t.replace(/^next\s+/, "");
  const wd = WEEKDAYS.findIndex((w) => word.length >= 3 && w.startsWith(word.slice(0, 3)) && w.startsWith(word));
  if (wd >= 0) {
    const ahead = (wd - fromDay(now).getDay() + 7) % 7 || 7;
    return addDays(now, ahead);
  }

  const m = t.match(/^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?$/);
  if (!m) return null;
  const month = MONTHS.indexOf(m[1].slice(0, 3));
  if (month < 0) return null;
  const make = (y: number) => {
    const d = new Date(y, month, Number(m[2]));
    return d.getMonth() === month ? toDay(d) : null;
  };
  if (m[3]) return make(Number(m[3]));
  const year = fromDay(now).getFullYear();
  const day = make(year);
  return day && day < now ? make(year + 1) : day;
}

/** Reads details off the end of a line: "Email Sam 10 min by Friday #admin". */
export function parseLine(line: string, now: string): Parsed {
  const out: Parsed = { title: line.trim(), notes: "", minutes: null, due_on: null, planned_on: null, bucket: null };
  for (let changed = true; changed; ) {
    changed = false;
    const take = (re: RegExp, read: (m: RegExpMatchArray) => boolean) => {
      const m = out.title.match(re);
      if (!m || m.index === 0 || !read(m)) return;
      out.title = out.title.slice(0, m.index).trim();
      changed = true;
    };
    if (!out.bucket) take(TAG, (m) => ((out.bucket = m[1]), true));
    if (!out.minutes)
      take(TIME, (m) => {
        const n = Math.round(Number(m[1]) * (m[2].toLowerCase().startsWith("h") ? 60 : 1));
        if (n < 1 || n > 1440) return false;
        out.minutes = n;
        return true;
      });
    if (!out.due_on) take(DUE, (m) => Boolean((out.due_on = parseDay(m[1], now))));
    if (!out.planned_on) take(PLANNED, (m) => Boolean((out.planned_on = parseDay(m[1], now))));
  }
  return out;
}

/**
 * Turns a messy pasted list into items. "Career:" on its own line puts what
 * follows in that bucket, and an indented line without a bullet is a note.
 */
export function parseList(text: string, now: string): Parsed[] {
  const out: Parsed[] = [];
  let bucket: string | null = null;
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const bullet = /^\s*(?:[-*•–]|\d+[.)])\s+/.test(raw);
    const indented = /^(?:\s{2,}|\t)/.test(raw);
    const line = raw.replace(/^\s*(?:[-*•–]|\d+[.)])\s+/, "").trim();

    if (!bullet && indented && out.length) {
      const last = out[out.length - 1];
      last.notes = last.notes ? `${last.notes}\n${line}` : line;
      continue;
    }
    const heading = line.match(/^#*\s*([^:]{1,40}):$/);
    if (heading && !bullet) {
      bucket = heading[1].trim();
      continue;
    }
    if (/^\[x\]/i.test(line)) continue;
    const item = parseLine(line.replace(/^\[\s?\]\s*/, ""), now);
    if (!item.title) continue;
    out.push({ ...item, bucket: item.bucket ?? bucket });
  }
  return out;
}

export const slug = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]+/gu, "");
