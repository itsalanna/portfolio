/**
 * One projection for everything: box lines, folders, shadow and the label all
 * go through `pj` so they share the same (x, y, z) → screen mapping.
 *
 * World axes: x = along the box's front, y = depth (away from the viewer),
 * z = up. Units are abstract "box units"; FileBox scales them to pixels.
 */
import { LOGO_H, LOGO_W } from "./logo";
import type { FileDoc } from "./types";

export type Proj = { ax: number; ay: number; bx: number; by: number; zf: number };
export type V3 = [number, number, number];
export type Mat = [number, number, number, number, number, number];

/**
 * Camera turned `yaw` degrees from straight-on, looking down at `pitch`.
 * yaw 45° + pitch 35.26° is true isometric; 0° is straight-on.
 */
function camera(yawDeg: number, pitchDeg: number): Proj {
  const y = (yawDeg * Math.PI) / 180;
  const p = (pitchDeg * Math.PI) / 180;
  const s = 1 / Math.cos(p); // scale so vertical edges stay 1:1 (45° → exactly ISO's 0.866 / 0.5)
  return {
    ax: Math.cos(y) * s,
    ay: Math.sin(y) * Math.sin(p) * s,
    bx: Math.sin(y) * s,
    by: -Math.cos(y) * Math.sin(p) * s,
    zf: 1,
  };
}

/** Desktop: halfway between isometric (45°) and straight-on (0°). */
export const ANGLED: Proj = camera(22.5, 35.26);
/** Phones: turned less, so the folders (and their names) get more of the narrow screen. */
export const ANGLED_PHONE: Proj = camera(12, 35.26);
/** Small screens: seen from the front, more top-down. */
export const FRONT: Proj = { ax: 1, ay: 0, bx: 0.18, by: -0.42, zf: 0.92 };

export const pj = (p: Proj, [x, y, z]: V3): [number, number] => [
  x * p.ax + y * p.bx,
  x * p.ay + y * p.by - z * p.zf,
];

const d = (p: Proj, pts: V3[]) =>
  "M" + pts.map((pt) => pj(p, pt).map((n) => n.toFixed(2)).join(" ")).join("L") + "Z";

/** Deterministic PRNG so "random" things are identical on every load. */
export function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Folder tab height in box units. */
export const BASE_TAB_H = 34;
export type TabPos = "left" | "center" | "right";
// every tab on the same side, like a run of real folders: they step up and back in the box
const TAB_CYCLE: TabPos[] = ["left"];
/** tab width as a fraction of the folder width, and its label margin as a fraction of the tab */
export const TAB_W = 0.42; // wide enough for "About & Contact" at full size, even on phones
export const TAB_PAD = 0.12;

export type Item =
  | { t: "face"; key: string; d: string; fill: "paper" | "ink"; n: number }
  | {
      t: "card";
      key: string;
      file: FileDoc;
      m: Mat;
      w: number;
      h: number;
      /** tab position, cycling left → center → right from front to back */
      tab: TabPos;
      liftOut: number;
      drop: number;
      n: number;
    };

export type BoxScene = {
  /** folder tab height in box units (taller on phones) */
  tabH: number;
  /** tab width as a fraction of the folder (wider on phones) */
  tabW: number;
  /** space visible below a tab before the next folder (folder units) */
  tabShow: number;
  /** built for a phone */
  compact: boolean;
  items: Item[];
  /** flat shadow shape on the floor, a shade darker than the page */
  shadow: string;
  label: { m: Mat; w: number; h: number };
  /** the lid, as its three visible faces (front, right, top). Only shown during the intro. */
  lid: string[];
  /** groundTop: highest screen point of the footprint + shadow, which must sit below the table line */
  bounds: { minX: number; maxX: number; minY: number; maxY: number; groundTop: number; boxMinX: number; boxMaxX: number; frontMinX: number; frontMaxX: number };
  mode: "angled" | "front";
};

const LEAN = (5 * Math.PI) / 180;

/** Hull of a point set (monotone chain), for the shadow outline. */
function hull(pts: [number, number][]) {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: [number, number][] = [];
  for (const p of s) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
    lo.push(p);
  }
  const up: [number, number][] = [];
  for (const p of s.reverse()) {
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
    up.push(p);
  }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

/**
 * `compact` (phones): same camera and same box front, but taller tabs spaced a little
 * further apart, so the folder names can be set large enough to read at phone size.
 */
export function buildScene(files: FileDoc[], mode: "angled" | "front", compact = false): BoxScene {
  // taller tabs (and folders spaced further apart) so the names can be set large
  const TAB_H = compact ? 80 : 60;
  const p = mode === "angled" ? (compact ? ANGLED_PHONE : ANGLED) : FRONT;
  const t = 0; // paper-thin walls: every top edge of the box is one identical line
  const L0 = mode === "angled" ? 760 : 460;
  const H = Math.round(L0 * (LOGO_H / LOGO_W)); // the box front has the logo's proportions
  const L = L0;
  // depth fits however many folders there are, so the back folder always hides the back rim
  const DY = compact ? 126 : 96;
  // gap from the front wall to the front-most folder: small, so the first folder sits near
  // the front and the whole stack (and the box depth) pulls forward
  const FRONT_GAP = 20;
  const D = t + FRONT_GAP + (Math.max(files.length, 1) - 1) * DY + 36;
  const _dy = DY; // deep enough that each tab clears the one in front
  const RISE = 46; // every folder stands the same height above the rim

  const items: Item[] = [];
  let faceN = 0;
  const face = (key: string, pts: V3[], fill: "paper" | "ink" = "paper") =>
    items.push({ t: "face", key, d: d(p, pts), fill, n: faceN++ });

  const up: V3 = [0, Math.sin(LEAN), Math.cos(LEAN)];
  const plus = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const upS = pj(p, up);
  const vAxis: [number, number] = [-upS[0], -upS[1]];

  // shadow on the floor: light from above and slightly behind-left, so the
  // shadow sits under the box and leans a little toward the front-right
  const rect = (g: number, ox: number, oy: number) =>
    ([[-g, -g, 0], [L + g, -g, 0], [L + g, D + g, 0], [-g, D + g, 0]] as V3[]).map((f) => pj(p, plus(f, [ox, oy, 0])));
  const path = (pts: [number, number][]) => "M" + pts.map((q) => q.map((n) => n.toFixed(2)).join(" ")).join("L") + "Z";
  // A true cast shadow. Light comes from above, in front and to the left, so every
  // point (x, y, z) lands on the table at (x + LX·z, y + LY·z): back and to the right.
  // The outline is the hull of the footprint plus the shadows of the box's top rim
  // and of the folders' top edges (tabs included), so it follows what actually stands there.
  const LX = 0.5; // to the right…
  const LY = 0.45; // …and back, across the table
  const onTable = ([x, y, z]: V3): V3 => [x + LX * z, y + LY * z, 0];
  const casters: V3[] = [
    [0, 0, 0], [L, 0, 0], [L, D, 0], [0, D, 0],
    [0, 0, H], [L, 0, H], [L, D, H], [0, D, H],
  ];
  const nF = Math.max(files.length, 1);
  for (let k = 0; k < nF; k++) {
    const y = t + FRONT_GAP + k * _dy;
    const top = plus([0, y, 0], up, H + 46 + TAB_H);
    casters.push([t, top[1], top[2]], [L - t, top[1], top[2]]);
  }
  const shadowPts = hull(casters.map((c) => pj(p, onTable(c))));
  const shadow = path(shadowPts);

  // interior: dark floor, back and left inner walls, back and left rims
  face("floor", [[t, t, 0], [L - t, t, 0], [L - t, D - t, 0], [t, D - t, 0]], "ink");
  face("back-in", [[t, D - t, 0], [L - t, D - t, 0], [L - t, D - t, H], [t, D - t, H]]);
  face("left-in", [[t, t, 0], [t, D - t, 0], [t, D - t, H], [t, t, H]]);
  face("back-top", [[0, D - t, H], [L, D - t, H], [L, D, H], [0, D, H]]);
  face("left-top", [[0, 0, H], [t, 0, H], [t, D, H], [0, D, H]]);

  // folders: `order` 1 is furthest back. Drawn back to front (painter's order).
  // folders span wall to wall, so their edges meet the inside of the box. On phones the
  // camera turns less, so a folder edge on the wall would sit almost on the rim line and
  // read as a jagged double line: there they stand a little in from both walls.
  const INSET = compact ? 22 : 0;
  const x0 = t + INSET;
  const x1 = L - t - INSET;
  const backToFront = [...files].sort((a, b) => a.order - b.order);
  const n = backToFront.length;
  const cards: Item[] = backToFront.map((file, i) => {
    const k = n - 1 - i; // 0 = front
    const y = t + FRONT_GAP + k * DY;
    const h = H + RISE;
    const [ox, oy] = pj(p, plus([x0, y, 0], up, h));
    return {
      t: "card",
      key: file.slug,
      file,
      m: [p.ax, p.ay, vAxis[0], vAxis[1], ox, oy],
      w: x1 - x0,
      h,
      tab: TAB_CYCLE[k % TAB_CYCLE.length],
      liftOut: (H + 8) / Math.cos(LEAN),
      drop: h + 200,
      n: k,
    };
  });
  items.push(...cards);

  // exterior, nearest the viewer
  face("front", [[0, 0, 0], [L, 0, 0], [L, 0, H], [0, 0, H]]);
  face("front-top", [[0, 0, H], [L, 0, H], [L, t, H], [0, t, H]]);
  face("right", [[L, 0, 0], [L, D, 0], [L, D, H], [L, 0, H]]);
  face("right-top", [[L - t, 0, H], [L, 0, H], [L, D, H], [L - t, D, H]]);

  const [lx, ly] = pj(p, [0, 0, H]);
  const label = { m: [p.ax, p.ay, 0, p.zf, lx, ly] as Mat, w: L, h: H };

  const xs: number[] = shadowPts.map((q) => q[0]);
  const ys: number[] = shadowPts.map((q) => q[1]);
  for (const pt of [[0, 0, 0], [L, 0, 0], [L, D, 0], [0, D, H], [L, D, H], [0, 0, H]] as V3[]) {
    const [x, y] = pj(p, pt);
    xs.push(x);
    ys.push(y);
  }
  for (const it of cards) if (it.t === "card") ys.push(it.m[5] - TAB_H * it.m[3]);

  // lid: a shallow box that sits over the top, deep enough to clear the folders' tabs,
  // overhanging the walls a little so it reads as a lid
  const e = 5;
  const z0 = H - 16;
  const z1 = H + RISE + TAB_H + 8;
  const lid = [
    d(p, [[-e, -e, z0], [L + e, -e, z0], [L + e, -e, z1], [-e, -e, z1]]),
    d(p, [[L + e, -e, z0], [L + e, D + e, z0], [L + e, D + e, z1], [L + e, -e, z1]]),
    d(p, [[-e, -e, z1], [L + e, -e, z1], [L + e, D + e, z1], [-e, D + e, z1]]),
  ];

  return {
    tabH: TAB_H,
    tabW: compact ? 0.86 : 0.54,
    // how far down (in folder units) the next folder's top edge falls below a tab:
    // each tab's name is centred in the strip from its top to that edge
    tabShow: DY * 0.72 - TAB_H,
    compact,
    items,
    shadow,
    label,
    lid,
    bounds: {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
      groundTop: Math.min(...shadowPts.map((q) => q[1])),
      // the box itself (walls and folders, no shadow), for centring it on phones
      boxMinX: Math.min(...xs.slice(shadowPts.length)),
      boxMaxX: Math.max(...xs.slice(shadowPts.length)),
      // the front face (the wordmark), which phones keep whole while the side may crop
      frontMinX: Math.min(pj(p, [0, 0, 0])[0], pj(p, [0, 0, H])[0]),
      frontMaxX: Math.max(pj(p, [L, 0, 0])[0], pj(p, [L, 0, H])[0]),
    },
    mode,
  };
}
