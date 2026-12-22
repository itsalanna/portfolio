"use client";

import { useRef } from "react";
import { keepScrollKeys } from "./ScrollMock";

const DIR = "/projects/weedmaps-menu/";

/** Each screen is cut in three: what is above the sticky row, the row itself, and the rest. */
const AFTER = { name: "store-details", w: 414, cuts: [494, 40, 1990] };
const BEFORE = { name: "store-before", w: 399, cuts: [735, 55, 1210] };

/** The store page in a phone the visitor scrolls, redesigned (store-details) or old (store-before).
    The status bar and buttons stay put (their ground fills in as the photo leaves), and the
    tabs (or, on the old page, the menu filters) stick beneath them. */
export default function StorePhone({ src, label, onEnlarge }: { src: string; label: string; onEnlarge?: () => void }) {
  const bar = useRef<SVGSVGElement>(null);
  const before = src.includes(BEFORE.name);
  const s = before ? BEFORE : AFTER;
  return (
    <div className={`fig-media phone ${before ? "light" : ""} ${onEnlarge ? "zoomable" : ""}`} onClick={onEnlarge} aria-label={onEnlarge ? `${label} — click to enlarge` : undefined}>
      {onEnlarge && (
        <button type="button" className="mock-zoom" onClick={(e) => { e.stopPropagation(); onEnlarge(); }} aria-label={`Enlarge ${label}`}>
          ⤢
        </button>
      )}
      <div className="phone-screen">
        <div
          className="phone-view"
          tabIndex={0}
          role="region"
          aria-label={label}
          onScroll={(e) => {
            const el = e.currentTarget;
            const px = (el.scrollTop / el.clientWidth) * s.w; // in the screenshot's own pixels
            // the old page's photo is light enough that its bar waits until the photo is nearly gone
            const t = before ? (px - 90) / 50 : (px - 10) / 70;
            bar.current?.style.setProperty("--on", String(Math.min(1, Math.max(0, t))));
          }}
          onKeyDown={keepScrollKeys}
        >
          {["top", "tabs", "rest"].map((part, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={part} className={part === "tabs" ? "phone-tabs" : undefined} src={`${DIR}${s.name}-${part}.png`} width={s.w} height={s.cuts[i]} alt="" draggable={false} />
          ))}
        </div>
        {before ? <BarBefore ref={bar} /> : <BarAfter ref={bar} />}
      </div>
    </div>
  );
}

type BarProps = { ref: React.Ref<SVGSVGElement> };

function BarBefore({ ref }: BarProps) {
  const ink = "color-mix(in srgb, #252935 calc(var(--on, 0) * 100%), #fff)";
  return (
    <svg ref={ref} className="phone-bar" viewBox="0 0 399 93" aria-hidden="true">
      <rect width="399" height="93" fill="#fff" style={{ opacity: "var(--on, 0)" }} />
      <text x="34.5" y="27" textLength="35" lengthAdjust="spacingAndGlyphs" style={{ fill: ink }}>11:06</text>
      <g style={{ fill: ink }}>
        <rect x="310" y="23.5" width="3" height="3.8" rx="0.8" />
        <rect x="314.6" y="21.5" width="3" height="5.8" rx="0.8" />
        <rect x="319.2" y="19.2" width="3" height="8.1" rx="0.8" />
        <rect x="323.8" y="16.8" width="3" height="10.5" rx="0.8" />
        <path d="M339 27.3 336.6 24.9a3.5 3.5 0 0 1 4.8 0Z" />
        <rect x="353.2" y="18.4" width="17.6" height="7.4" rx="1.8" />
        <path d="M373 20.4v3.6a2 2 0 0 0 0-3.6Z" opacity="0.5" />
      </g>
      <g fill="none" strokeWidth="1.9" style={{ stroke: ink }}>
        <path d="M334.3 22.6a6.7 6.7 0 0 1 9.4 0M331.9 20a10.2 10.2 0 0 1 14.2 0" />
        <rect x="351.6" y="16.8" width="20.8" height="10.6" rx="3.2" strokeWidth="1" opacity="0.5" />
      </g>
      <g fill="#e6e3e4" fillOpacity="0.94">
        <circle cx="31" cy="62.7" r="15.4" />
        <circle cx="322" cy="62.7" r="15.4" />
        <circle cx="368.5" cy="62.7" r="15.4" />
      </g>
      <g fill="none" stroke="#5f626b" strokeWidth="1.9">
        <path d="M34.6 55.6 27.6 62.8l7 7.2" strokeWidth="2.4" />
        <path d="M319 60.6h-2.6v9.6h11.2v-9.6H325M322 66.4V56.2M318.7 59l3.3-3.3 3.3 3.3" strokeWidth="1.7" />
      </g>
      {/* the cart */}
      <path d="M361 56.4h3l3 8.8h9.2" fill="none" stroke="#5f626b" strokeWidth="1.7" />
      <path d="M364.6 57.4h12.6l-2 6.4h-8.4Z" fill="#5f626b" />
      <circle cx="367.6" cy="69" r="1.7" fill="#5f626b" />
      <circle cx="374.6" cy="69" r="1.7" fill="#5f626b" />
    </svg>
  );
}

function BarAfter({ ref }: BarProps) {
  return (
    <svg ref={ref} className="phone-bar" viewBox="0 0 414 100" aria-hidden="true">
      <rect width="414" height="100" fill="#171c1e" style={{ opacity: "var(--on, 0)" }} />
      <text x="37" y="33" textLength="35" lengthAdjust="spacingAndGlyphs">9:41</text>
      <g fill="#fff">
        <rect x="320" y="28.5" width="3.4" height="4.5" rx="0.9" />
        <rect x="325.2" y="26.3" width="3.4" height="6.7" rx="0.9" />
        <rect x="330.4" y="23.9" width="3.4" height="9.1" rx="0.9" />
        <rect x="335.6" y="21.2" width="3.4" height="11.8" rx="0.9" />
        <path d="M355.5 33 352.9 30.3a3.9 3.9 0 0 1 5.2 0Z" />
        <rect x="373" y="22.8" width="20" height="8.4" rx="2" />
        <path d="M396.6 25v4a2.2 2.2 0 0 0 0-4Z" opacity="0.5" />
      </g>
      <g fill="none" stroke="#fff" strokeWidth="2">
        <path d="M350.4 27.8a7.4 7.4 0 0 1 10.2 0M347.7 25a11.3 11.3 0 0 1 15.6 0" />
        <rect x="371.2" y="21" width="23.6" height="12" rx="3.6" strokeWidth="1" opacity="0.5" />
      </g>
      <g fill="#33363f" fillOpacity="0.88">
        <circle cx="33" cy="71" r="17.2" />
        <circle cx="339" cy="71" r="17.2" />
        <circle cx="381" cy="71" r="17.2" />
      </g>
      <g fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M37 62.8 29 71l8 8.2" />
        <path d="M335 69h-3v12h14V69h-3M339 75.5V62.5M335.6 65.8l3.4-3.4 3.4 3.4" />
        <path d="M374 68h14v12.4h-14ZM377.6 70.6v-4.4a3.4 3.4 0 0 1 6.8 0v4.4" />
      </g>
    </svg>
  );
}
