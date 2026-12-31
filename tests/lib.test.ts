import { describe, expect, it } from "vitest";
import { dayLabel, duration, weekStart } from "@/lib/dates";
import { parseDay, parseLine, parseList } from "@/lib/parse";
import { lightestDay, pick, rank, workable } from "@/lib/pick";
import { moveTo, stageOf } from "@/lib/stage";
import { readBackup, withoutBucket, withoutItem } from "@/lib/store";
import type { Bucket, Item } from "@/lib/types";
import { weekSummary } from "@/lib/week";

const NOW = "2026-12-30"; // a Wednesday
const at = "2026-12-30T18:00:00.000Z";
let n = 0;
const item = (over: Partial<Item>): Item => ({
  id: `i${++n}`, bucket_id: "a", parent_id: null, title: "Thing", notes: "", minutes: null, energy: null,
  due_on: null, planned_on: null, times_moved: 0, done_at: null, touched_at: at, created_at: `2026-12-01T00:00:${String(n % 60).padStart(2, "0")}Z`, ...over,
});
const bucket = (id: string, goal = ""): Bucket => ({ id, name: id, goal, position: 0 });
const ask = (items: Item[], over = {}) =>
  pick({ items, buckets: [bucket("a"), bucket("b")], minutes: 20, bucketId: null, energy: null, now: NOW, ...over });

describe("dates", () => {
  it("names days the way people say them", () => {
    expect(dayLabel("2026-12-31", NOW)).toBe("tomorrow");
    expect(dayLabel("2027-01-01", NOW)).toBe("Friday");
    expect(weekStart(NOW)).toBe("2026-12-28");
    expect(duration(180)).toBe("3 h");
  });
  it("reads days, always looking ahead", () => {
    expect(parseDay("friday", NOW)).toBe("2027-01-01");
    expect(parseDay("wednesday", NOW)).toBe("2027-01-06");
    expect(parseDay("Feb 1", NOW)).toBe("2027-02-01");
    expect(parseDay("Feb 30", NOW)).toBeNull();
    expect(parseDay("2027-02-31", NOW)).toBeNull();
  });
});

describe("reading what people type", () => {
  it("takes time, due date and bucket off the end in any order", () => {
    expect(parseLine("Call the bank 10 min by Friday", NOW)).toMatchObject({ title: "Call the bank", minutes: 10, due_on: "2027-01-01" });
    expect(parseLine("Renew passport by feb 1 (1.5h) #admin", NOW)).toMatchObject({ title: "Renew passport", minutes: 90, due_on: "2027-02-01", bucket: "admin" });
    expect(parseLine("Email Sam tomorrow", NOW)).toMatchObject({ title: "Email Sam", planned_on: "2026-12-31" });
  });
  it("leaves ordinary words alone", () => {
    for (const t of ["Run 5 km", "Stand by me", "Read 20 pages", "Fix the 5 km bug", "Sunday", "20 min"])
      expect(parseLine(t, NOW).title).toBe(t);
  });
  it("reads headings, bullets, notes and ticked lines", () => {
    const list = parseList("Career:\n- Apply for the job\n    Fix the resume first.\n- Stay, or go?\n\nDay job:\n1. Plan the phase by 2027-03-31\n[x] Old thing\n[ ] New thing", NOW);
    expect(list.map((i) => [i.bucket, i.title])).toEqual([
      ["Career", "Apply for the job"], ["Career", "Stay, or go?"], ["Day job", "Plan the phase"], ["Day job", "New thing"],
    ]);
    expect(list[0].notes).toBe("Fix the resume first.");
    expect(list[2].due_on).toBe("2027-03-31");
  });
});

describe("picking one thing", () => {
  it("puts deadlines first and says why", () => {
    const due = item({ title: "Due", minutes: 10, due_on: "2026-12-31" });
    expect(ask([item({ minutes: 20 }), due])).toMatchObject({ kind: "item", item: { id: due.id }, reason: "It's due tomorrow." });
  });
  it("never suggests questions, finished items, or an item with open steps", () => {
    const big = item({ title: "Big" });
    const step = item({ title: "Step", parent_id: big.id });
    expect(workable([big, step, item({ title: "Stay or go?" }), item({ done_at: at })]).map((i) => i.title)).toEqual(["Step"]);
  });
  it("leaves out the steps of something already finished", () => {
    const big = item({ done_at: at });
    expect(workable([big, item({ parent_id: big.id })])).toEqual([]);
  });
  it("comes back to what's in Doing, unless something is due", () => {
    const big = item({ title: "Big", doing: true });
    const step = item({ title: "Step", parent_id: big.id, minutes: 10 });
    const other = item({ title: "Other", minutes: 20 });
    expect(ask([other, big, step])).toMatchObject({ item: { title: "Step" }, reason: "You've already started this one." });
    expect(ask([other, big, step, item({ title: "Late", due_on: "2026-12-29" })])).toMatchObject({ item: { title: "Late" } });
  });
  it("only offers a slice when nothing fits", () => {
    const big = item({ minutes: 120 });
    expect(ask([big])).toMatchObject({ kind: "slice", item: { id: big.id } });
    expect(ask([big, item({ title: "Small", minutes: 5 })])).toMatchObject({ kind: "item", item: { title: "Small" } });
  });
  it("respects the bucket, skips, and days that haven't come yet", () => {
    const a = item({ title: "A", minutes: 10 });
    const later = item({ title: "Later", minutes: 10, planned_on: "2027-01-02", due_on: "2027-01-05" });
    expect(ask([a], { bucketId: "b" })).toEqual({ kind: "none", why: "empty" });
    expect(ask([a], { skip: new Set([a.id]) })).toEqual({ kind: "none", why: "seen-all" });
    expect(ask([a, later])).toMatchObject({ item: { title: "A" } });
    expect(ask([later])).toMatchObject({ item: { title: "Later" } });
  });
  it("matches energy and leans towards buckets with a goal", () => {
    const sharp = item({ title: "Sharp", minutes: 20, energy: "sharp" });
    const low = item({ title: "Low", minutes: 20, energy: "low" });
    expect(ask([sharp, low], { energy: "low" })).toMatchObject({ item: { title: "Low" } });
    expect(ask([sharp, low], { energy: "sharp" })).toMatchObject({ item: { title: "Sharp" } });
    const goal = item({ title: "Goal", bucket_id: "g", minutes: 20 });
    expect(ask([low, goal], { buckets: [bucket("a"), bucket("g", "Lead a project")] })).toMatchObject({ item: { title: "Goal" }, reason: "It moves you towards “Lead a project”." });
  });
  it("ranks questions last and finds the lightest day", () => {
    const q = item({ title: "Why?", due_on: "2026-12-30" });
    expect(rank([q, item({ title: "Do" })], [bucket("a")], NOW).map((i) => i.title)).toEqual(["Do", "Why?"]);
    expect(lightestDay([item({ planned_on: "2026-12-31", minutes: 30 })], NOW)).toBe("2027-01-01");
  });
});

describe("board columns", () => {
  it("moves an item between columns and back", () => {
    const i = item({});
    expect(stageOf(i)).toBe("todo");
    expect(stageOf(moveTo(i, "doing"))).toBe("doing");
    const done = moveTo(moveTo(i, "doing"), "done", at);
    expect(done).toMatchObject({ done_at: at, doing: false });
    expect(stageOf(moveTo(done, "todo"))).toBe("todo");
  });
});

describe("saving", () => {
  it("keeps items when their bucket goes, and drops steps with their item", () => {
    const big = item({});
    const s = { buckets: [bucket("a")], items: [big, item({ parent_id: big.id })], sessions: [] };
    expect(withoutBucket(s, "a").items.every((i) => i.bucket_id === null)).toBe(true);
    expect(withoutItem(s, big.id).items).toHaveLength(0);
  });
  it("only accepts real backups", () => {
    const s = { buckets: [bucket("a")], items: [item({})], sessions: [] };
    expect(readBackup(JSON.stringify(s))).toEqual(s);
    for (const bad of ["", "{}", "[]", '{"buckets":[1],"items":[],"sessions":[]}']) expect(readBackup(bad)).toBeNull();
  });
  it("adds up the week", () => {
    const s = { id: "s", item_id: null, bucket_id: "a", minutes_planned: 20, minutes_spent: 25, energy: null, outcome: "done" as const, started_at: at, ended_at: at };
    expect(weekSummary([item({ done_at: at })], [s, { ...s, id: "t", ended_at: "2026-12-20T18:00:00Z" }], [bucket("a")], NOW)).toEqual({ done: 1, started: 1, top: { name: "a", minutes: 25 } });
  });
});
