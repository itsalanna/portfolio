/**
 * A tab name keeps its normal size unless it can't fit its tab; then it shrinks just
 * enough. Measures in Nimbus Sans Condensed Bold (with a rough guess on the server).
 */
let ctx: CanvasRenderingContext2D | null | undefined;

/** width of `text` at 1px, in px */
export function labelWidth1(text: string) {
  if (typeof document === "undefined") return text.length * 0.5;
  if (ctx === undefined) ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return text.length * 0.5;
  ctx.font = '700 100px "nimbus-sans-condensed", "Arial Narrow", Arial, sans-serif';
  return ctx.measureText(text).width / 100;
}

/** least space between "Project N" (left) and the project's name (right), in em */
export const SPLIT_GAP = 1.5;

/** largest size ≤ `size` at which the tab's text fits in `room` */
/** what a folder's tab says: "Project 1 — Dental AI", or just the name */
export const tabText = (label: string, prefix?: string) => (prefix ? `${prefix} — ${label}` : label);

export function fitLabel(text: string, size: number, room: number, prefix?: string) {
  const w = labelWidth1(text) + (prefix ? labelWidth1(prefix) + SPLIT_GAP : 0);
  return Math.min(size, room / w);
}
