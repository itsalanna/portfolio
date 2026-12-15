"use client";

import { useRef } from "react";

const SRC = "/projects/weedmaps-menu/store-details";
const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];

/** The redesigned store details in a phone the visitor scrolls. The status bar and buttons stay
    put (their ground darkens as the photo leaves), and the tabs stick beneath them. */
export default function StorePhone({ label }: { label: string }) {
  const bar = useRef<SVGRectElement>(null);
  return (
    <div className="fig-media phone">
      <div className="phone-screen">
        <div
          className="phone-view"
          tabIndex={0}
          role="region"
          aria-label={label}
          onScroll={(e) => {
            const el = e.currentTarget;
            const px = (el.scrollTop / el.clientWidth) * 414; // in the screenshot's own pixels
            bar.current?.setAttribute("opacity", String(Math.min(1, Math.max(0, (px - 10) / 70))));
          }}
          // while the phone has focus these keys scroll it, rather than turning the folder's pages
          onKeyDown={(e) => SCROLL_KEYS.includes(e.key) && e.stopPropagation()}
        >
          {/* eslint-disable @next/next/no-img-element */}
          <img src={`${SRC}-top.png`} width={414} height={494} alt="" draggable={false} />
          <img className="phone-tabs" src={`${SRC}-tabs.png`} width={414} height={40} alt="" draggable={false} />
          <img src={`${SRC}-rest.png`} width={414} height={1990} alt="" draggable={false} />
          {/* eslint-enable @next/next/no-img-element */}
        </div>
        <svg className="phone-bar" viewBox="0 0 414 100" aria-hidden="true">
          <rect ref={bar} width="414" height="100" fill="#171c1e" opacity="0" />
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
      </div>
    </div>
  );
}
