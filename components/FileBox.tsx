"use client";

import { LOGO_PATHS, LOGO_W } from "@/lib/logo";
import { memo, useEffect, useState } from "react";
import { fitLabel, tabText } from "@/lib/fitLabel";
import { TAB_PAD, type BoxScene, type Item } from "@/lib/iso";
import { isDark } from "@/lib/types";

type Props = {
  scene: BoxScene;
  k: number;
  tx: number;
  ty: number;
  width: number;
  height: number;
  intro: boolean;
  focused: string | null;
  lifted: string | null;
  hidden: string | null;
  idle: string | null;
  onCard: (slug: string) => void;
  onCardHover: (slug: string) => void;
  registerCard: (slug: string, el: SVGGElement | null) => void;
};

/** the name size every tab shares: the largest at which every name fits its tab */
function sharedSize(scene: BoxScene, k: number) {
  const TAB_H = scene.tabH;
  const fs0 = scene.compact ? Math.min(18 / k, TAB_H * 0.58) : Math.min(24 / k, TAB_H * 0.46);
  let fs = fs0;
  for (const it of scene.items)
    if (it.t === "card") {
      // names are drawn squeezed (see CardFace), so they have that much more room
      const [ma, mb, mc, md] = it.m;
      const q = Math.min(1, Math.hypot(mc, md) / Math.hypot(ma, mb));
      fs = Math.min(fs, fitLabel(tabText(it.file.label, it.file.prefix), fs0, (it.w * scene.tabW * (1 - 2 * TAB_PAD)) / q));
    }
  return fs;
}

function CardFace({ it, k, TAB_H, TAB_W, fs, below }: { it: Extract<Item, { t: "card" }>; k: number; TAB_H: number; TAB_W: number; fs: number; below: number }) {
  const f = it.file;
  const fg = isDark(f.color) ? "var(--cream)" : "var(--ink)";
  // label ~15px on screen on desktop (12.5px on phones), always fitting its tab
  const tabW = it.w * TAB_W;
  // centred between the tab's top and the next folder's edge (what you can see of the tab)
  const baseY = (-TAB_H + below) / 2 + fs * 0.36;
  const tx0 = it.tab === "left" ? 0 : it.tab === "center" ? (it.w - tabW) / 2 : it.w - tabW;
  const tx1 = tx0 + tabW;
  // the camera draws a folder wider than it is tall; squeeze the name back so the
  // condensed face keeps its true proportions in the box (as on the open tab)
  const [ma, mb, mc, md] = it.m;
  const q = Math.min(1, Math.hypot(mc, md) / Math.hypot(ma, mb));
  const squeeze = (x: number) => `matrix(${q} 0 0 1 ${x * (1 - q)} 0)`;
  const shape =
    `M0 0 L${tx0} 0 L${tx0} ${-TAB_H} L${tx1} ${-TAB_H} L${tx1} 0 ` +
    `L${it.w} 0 L${it.w} ${it.h} L0 ${it.h} Z`;
  return (
    <>
      {/* black outline so each folder separates from the one behind it */}
      <path d={shape} fill={`var(--file-${f.color})`} stroke="var(--ink)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="miter" />
      {/* the only text on a folder: its name, on the tab */}
      {/* the folder's name, in title case with normal spacing, set in from the tab's left edge */}
      {/* projects: "Project N — Name"; other folders: just the name */}
      <text fill={fg} className="card-label" fontSize={fs} x={tx0 + tabW * TAB_PAD} y={baseY} transform={squeeze(tx0 + tabW * TAB_PAD)}>
        {tabText(f.label, f.prefix)}
      </text>
    </>
  );
}

function FileBoxImpl(p: Props) {
  const { scene, k } = p;
  // every tab name is the same size (re-measured once the fonts load)
  const labelFs = sharedSize(scene, k);
  // re-measure tab names once the fonts have loaded
  const [, setFontsTick] = useState(0);
  useEffect(() => {
    document.fonts?.ready.then(() => setFontsTick((n) => n + 1));
  }, []);
  return (
    <svg
      className={`filebox ${p.intro ? "intro" : ""}`}
      width={p.width}
      height={p.height}
      viewBox={`0 0 ${p.width} ${p.height}`}
      aria-hidden="true"
      style={
        {
          "--hov": `${-18 / k}px`,
          "--idle": `${-8 / k}px`,
          // how far the box falls in from: from above the top of the screen
          "--fall": `${-(p.ty / k + scene.bounds.maxY - scene.bounds.minY + 120)}px`,
        } as React.CSSProperties
      }
    >
      <g transform={`translate(${p.tx} ${p.ty}) scale(${k})`} strokeLinejoin="miter" strokeMiterlimit={1.6}>
        {/* no cast shadow: the box stands on the table line alone */}
        <g className="box-group">
        {scene.items.map((it) => {
          if (it.t === "face")
            return (
              <path
                key={it.key}
                className={`face face-${it.fill}`}
                d={it.d}
                pathLength={1}
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
                style={{ "--n": it.n } as React.CSSProperties}
              />
            );
          const slug = it.file.slug;
          const cls = [
            "card",
            p.focused === slug && "is-focus",
            p.lifted === slug && "is-lifted",
            p.hidden === slug && "is-hidden",
            p.idle === slug && "is-idle",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <g key={it.key} transform={`matrix(${it.m.join(" ")})`} ref={(el) => p.registerCard(slug, el)} data-w={it.w} data-h={it.h} data-lift={it.liftOut} data-tab={it.tab}>
              <g
                className={cls}
                style={{ "--drop": `${-it.drop}px`, "--i": it.n, "--out": `${-it.liftOut}px` } as React.CSSProperties}
                onClick={() => p.onCard(slug)}
                onPointerEnter={() => p.onCardHover(slug)}
              >
                <g className="card-lift">
                  <CardFace it={it} k={k} TAB_H={scene.tabH} TAB_W={scene.tabW} fs={labelFs} below={scene.tabShow} />
                  {/* focus ring: 2px paper-white, with an ink keyline so it reads on the white box too */}
                  <rect className="card-ring ring-ink" x={-6 / k} y={-scene.tabH - 6 / k} width={it.w + 12 / k} height={it.h + scene.tabH + 12 / k} strokeWidth={4 / k} />
                  <rect className="card-ring" x={-6 / k} y={-scene.tabH - 6 / k} width={it.w + 12 / k} height={it.h + scene.tabH + 12 / k} strokeWidth={2 / k} />
                </g>
              </g>
            </g>
          );
        })}
        <g transform={`matrix(${scene.label.m.join(" ")})`}>
          {/* the logo, inset evenly (7%) on the front face, which shares its proportions */}
          <g
            className="box-logo"
            transform={`translate(${scene.label.w * 0.07} ${scene.label.h * 0.07}) scale(${(scene.label.w * 0.86) / LOGO_W})`}
          >
            {LOGO_PATHS.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        </g>
        {/* the lid: on while the box falls, then lifted off and away */}
        {p.intro && (
          <g className="box-lid">
            {scene.lid.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        )}
        </g>
      </g>
    </svg>
  );
}

export const FileBox = memo(FileBoxImpl);
