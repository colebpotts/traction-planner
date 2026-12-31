export type Energy = "low" | "normal" | "sharp";
export type Outcome = "done" | "more" | "not_today";

export const COLORS = ["pine", "sky", "plum", "coral", "gold", "slate"] as const;
export type Color = (typeof COLORS)[number];

export interface Bucket {
  id: string;
  name: string;
  color: Color;
  goal: string;
  position: number;
}

export interface Item {
  id: string;
  bucket_id: string | null;
  /** Set when this is a small step carved out of a bigger item. */
  parent_id: string | null;
  title: string;
  notes: string;
  minutes: number | null;
  energy: Energy | null;
  /** A real deadline. The app never changes it by itself. */
  due_on: string | null;
  /** The day you intend to do it. The app may move this one. */
  planned_on: string | null;
  times_moved: number;
  done_at: string | null;
  touched_at: string;
  created_at: string;
}

export interface Session {
  id: string;
  item_id: string | null;
  bucket_id: string | null;
  minutes_planned: number;
  minutes_spent: number;
  energy: Energy | null;
  outcome: Outcome;
  started_at: string;
  ended_at: string;
}

export interface Snapshot {
  buckets: Bucket[];
  items: Item[];
  sessions: Session[];
}

/** An open question is something to think about, not a task to suggest. */
export const isQuestion = (item: Pick<Item, "title">) => item.title.trim().endsWith("?");
