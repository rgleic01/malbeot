// The last 30 things said, for reading back from the Esc menu (plan 04). Kept for the session only.
import type { Line } from "../rules/content";

export type Said = { who?: Line; line: Line; vars?: Record<string, string | number> };
const KEEP = 30;
const said: Said[] = [];

export function remember(s: Said): void {
  said.push(s);
  if (said.length > KEEP) said.shift();
}

/** Oldest first. */
export const recent = (): readonly Said[] => said;
