import type { Metadata } from "next";
import { Board } from "@/components/Board";

export const metadata: Metadata = { title: "My board" };

export default function Page() {
  return <Board />;
}
