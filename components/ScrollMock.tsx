"use client";

import type { CSSProperties, KeyboardEvent } from "react";

const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
/** while a mockup has focus these keys scroll it, rather than turning the folder's pages */
export const keepScrollKeys = (e: KeyboardEvent) => {
  if (SCROLL_KEYS.includes(e.key)) e.stopPropagation();
};

type Part = { src: string; x: number; y: number; w: number; h: number };
type Mock = {
  /** the drawing every measurement below is in */
  size: [number, number];
  /** the device, drawn over everything; its screen is see-through */
  frame: Part;
  /** the window onto the page; its edges hide under the frame */
  screen: { x: number; y: number; w: number; h: number; r: number };
  /** pieces that stay put: status bar and navigation */
  fixed: Part[];
  /** the full-length page, where it rests before scrolling */
  page: Part;
};

const A = "/projects/weedmaps-420/";
const E = "/projects/weedmaps-events/";

const app = (src: string, h: number): Mock => ({
  size: [685, 1356],
  frame: { src: A + "phone-frame.webp", x: 0, y: 0, w: 685, h: 1356 },
  screen: { x: 44, y: 40, w: 597, h: 1276, r: 84 },
  fixed: [
    { src: A + "app-header.webp", x: 49.6, y: 44.9, w: 585.8, h: 156.2 },
    { src: A + "app-nav.webp", x: 42, y: 1173.7, w: 601, h: 142.1 },
  ],
  page: { src: A + src, x: 49.6, y: 44.9, w: 585.8, h: h * 0.781 },
});

const MOCKS: Record<string, Mock> = {
  [A + "pre-event.webp"]: app("pre-event.webp", 6692),
  [A + "event-1.webp"]: app("event-1.webp", 8968),
  [A + "event-2.webp"]: app("event-2.webp", 4160),
  [A + "desktop-landing.webp"]: {
    size: [1750, 1050],
    frame: { src: A + "laptop-frame.webp", x: 0, y: 0, w: 1750, h: 1050 },
    screen: { x: 226, y: 94, w: 1298, h: 814, r: 14 },
    fixed: [{ src: A + "desktop-nav.webp", x: 229.2, y: 96.7, w: 1291.6, h: 87 }],
    page: { src: A + "desktop-landing.webp", x: 229.2, y: 80.8, w: 1291.6, h: 3026.4 },
  },
  [E + "event-detail-mweb.webp"]: {
    size: [600, 1194],
    frame: { src: E + "phone-frame.webp", x: 0, y: -16.3, w: 600, h: 1226.7 },
    screen: { x: 27, y: 9, w: 546, h: 1176, r: 74 },
    fixed: [{ src: E + "event-nav.webp", x: 31.4, y: 13.6, w: 537.2, h: 132.4 }],
    page: { src: E + "event-detail-mweb.webp", x: 31.4, y: 13.6, w: 537.2, h: 2735.3 },
  },
};

export const hasMock = (src: string) => src in MOCKS;

/** A framed screen the visitor scrolls: the page moves, its header and navigation stay put. */
export default function ScrollMock({ src, label, onEnlarge }: { src: string; label: string; onEnlarge?: () => void }) {
  const m = MOCKS[src];
  const [W] = m.size;
  const u = (n: number) => `calc(100cqw * ${+(n / W).toFixed(5)})`; // drawing units → share of the mockup's width
  const at = (p: Part): CSSProperties => ({ position: "absolute", left: u(p.x), top: u(p.y), width: u(p.w), height: u(p.h) });
  const s = m.screen;
  return (
    <div className={`fig-media mock ${onEnlarge ? "zoomable" : ""}`} onClick={onEnlarge} aria-label={onEnlarge ? `${label} — click to enlarge` : undefined}>
      {onEnlarge && (
        <button type="button" className="mock-zoom" onClick={(e) => { e.stopPropagation(); onEnlarge(); }} aria-label={`Enlarge ${label}`}>
          ⤢
        </button>
      )}
      <div className="mock-screen" style={{ position: "absolute", left: u(s.x), top: u(s.y), width: u(s.w), height: u(s.h), borderRadius: u(s.r) }}>
        {/* eslint-disable @next/next/no-img-element */}
        <div className="phone-view" tabIndex={0} role="region" aria-label={label} onKeyDown={keepScrollKeys}>
          <img
            src={m.page.src}
            alt=""
            draggable={false}
            style={{ width: u(m.page.w), height: u(m.page.h), marginLeft: u(m.page.x - s.x), marginTop: u(m.page.y - s.y) }}
          />
        </div>
        {m.fixed.map((p) => (
          <img key={p.src} className="mock-part" src={p.src} alt="" draggable={false} style={at({ ...p, x: p.x - s.x, y: p.y - s.y })} />
        ))}
      </div>
      <img className="mock-part" src={m.frame.src} alt="" draggable={false} style={at(m.frame)} />
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}
