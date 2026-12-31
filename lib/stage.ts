import type { Item } from "./types";

export type Stage = "todo" | "doing" | "done";

export const STAGES: { id: Stage; name: string }[] = [
  { id: "todo", name: "To do" },
  { id: "doing", name: "Doing" },
  { id: "done", name: "Done" },
];

export const stageOf = (item: Item): Stage => (item.done_at ? "done" : item.doing ? "doing" : "todo");

export function moveTo(item: Item, stage: Stage, at = new Date().toISOString()): Item {
  return { ...item, doing: stage === "doing", done_at: stage === "done" ? (item.done_at ?? at) : null, touched_at: at };
}
