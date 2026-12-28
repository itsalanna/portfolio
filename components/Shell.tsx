"use client";

import { animate } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useLayoutEffect } from "react";
import { buildScene } from "@/lib/iso";
import type { FileDoc } from "@/lib/types";
import { FileBox } from "./FileBox";
import { TabLabel } from "./TabLabel";
import { FileView, type Rect } from "./FileView";

type Phase = "closed" | "lifting" | "flying-in" | "open" | "closing" | "flying-out";
const EASE_INOUT = [0.7, 0, 0.2, 1] as const;

function fileForPath(files: FileDoc[], raw: string) {
  // the static export uses folder URLs (/work/videa/), so ignore a trailing slash
  const path = raw.length > 1 ? raw.replace(/\/+$/, "") : raw;
  if (path === "/about") return files.find((f) => f.compartment === "about") ?? null;
  return files.find((f) => f.route === path) ?? null;
}

/** how far the open folder's tab stands out from its right edge, in px */
const OPEN_TAB = 52; // wide enough for the 22px name
const OPEN_TAB_PHONE = 34; // and for the 12px name

/**
 * The opened folder is a spread of two panels joined at a spine. It is turned a quarter
 * turn from how it sits in the box, so its tab stands on its right edge.
 * Desktop: side by side; the folder lands as the right panel (its back, with the tab and pages)
 * and its cover swings open to the left. Phones: stacked; the back is the top panel and the
 * cover swings down to the bottom. `panel` is the closed folder; `spread` is both panels.
 */
function folderLayout(vw: number, vh: number): { panel: Rect; spread: Rect; vertical: boolean; tabT: number } {
  if (vw < 640) {
    const top = 14;
    const w = vw - 20 - OPEN_TAB_PHONE; // room for the tab on the right
    // one full-height page at a time: turned pages flip down over the bottom edge, out of view
    const ph = vh - top - 40; // clear of the light / dark toggle below
    return { panel: { x: 10, y: top, w, h: ph }, spread: { x: 10, y: top, w, h: ph }, vertical: true, tabT: OPEN_TAB_PHONE };
  }
  // as big as the screen allows: up to 760 × 840 a panel, with room for the tab on the right
  const pw = Math.floor(Math.min(760, (vw - 64 - OPEN_TAB) / 2));
  const h = Math.min(840, vh - 72);
  const x = (vw - pw * 2 - OPEN_TAB) / 2;
  const y = (vh - h) / 2;
  return { panel: { x: x + pw, y, w: pw, h }, spread: { x, y, w: pw * 2, h }, vertical: false, tabT: OPEN_TAB };
}

/** how much a transform scales things, on average */
const scaleOf = (m: DOMMatrix) => Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
const mstr = (m: DOMMatrix) => `matrix(${m.a},${m.b},${m.c},${m.d},${m.e},${m.f})`;
/**
 * Blend two 2D transforms by their parts (move, turn, scale, slant) rather than
 * number by number. A straight number blend between the folder's slanted pose in
 * the box and its flat open pose flattens it partway (the text looked squished);
 * blending the parts keeps it full-bodied all the way, as if pulled straight out.
 */
type Parts = { x: number; y: number; rot: number; sx: number; sy: number; skew: number };
const parts = (m: DOMMatrix): Parts => {
  const sx = Math.hypot(m.a, m.b);
  const a1 = m.a / sx, b1 = m.b / sx;
  let skew = a1 * m.c + b1 * m.d;
  const c1 = m.c - a1 * skew, d1 = m.d - b1 * skew;
  let sy = Math.hypot(c1, d1);
  skew /= sy;
  if (m.a * m.d - m.b * m.c < 0) sy = -sy;
  return { x: m.e, y: m.f, rot: Math.atan2(b1, a1), sx, sy, skew };
};
const lerpM = (a: DOMMatrix, b: DOMMatrix, t: number) => {
  const p = parts(a), q = parts(b);
  let dr = q.rot - p.rot;
  if (dr > Math.PI) dr -= 2 * Math.PI;
  if (dr < -Math.PI) dr += 2 * Math.PI;
  const L = (u: number, v: number) => u + (v - u) * t;
  const rot = p.rot + dr * t, sx = L(p.sx, q.sx), sy = L(p.sy, q.sy), skew = L(p.skew, q.skew);
  const cos = Math.cos(rot), sin = Math.sin(rot);
  return new DOMMatrix([cos * sx, sin * sx, (cos * skew - sin) * sy, (sin * skew + cos) * sy, L(p.x, q.x), L(p.y, q.y)]);
};

/** undoes a transform's stretch (but not its turn or slant), for text printed on the folder */
const counter = (m: DOMMatrix) => {
  const p = parts(m);
  return { gx: 1 / p.sx, gy: 1 / Math.abs(p.sy) };
};

export default function Shell({ files }: { files: FileDoc[] }) {
  const pathname = usePathname();
  const router = useRouter();
  // second design option: the box lives at /v2, where a folder opens a full-page
  // scrolling case study (/v2/work/slug) instead of the folder spread. The live
  // experience ("/", "/work/*", "/about") is untouched.
  const v2 = pathname.startsWith("/v2");
  const v2Study = pathname.startsWith("/v2/work/");
  const target = useMemo(() => (v2 ? null : fileForPath(files, pathname)), [files, pathname, v2]);

  const [vp, setVp] = useState<{ w: number; h: number } | null>(null);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => {
      setVp({ w: window.innerWidth, h: window.innerHeight });
      setReduced(mq.matches);
    };
    on();
    window.addEventListener("resize", on);
    mq.addEventListener("change", on);
    return () => {
      window.removeEventListener("resize", on);
      mq.removeEventListener("change", on);
    };
  }, []);

  // the box is the same on every screen: same angle and proportions, just scaled to fit
  const mode = "angled" as const;
  const narrow = !!vp && vp.w < 640;
  const scene = useMemo(() => buildScene(files, mode, narrow), [files, mode, narrow]);

  const fit = useMemo(() => {
    if (!vp) return null;
    const { w: vw, h: vh } = vp;
    const b = scene.bounds;
    // the box itself (no shadow) sits in the middle of the screen, as big as it can
    // while keeping a margin; the table line runs along its footprint.
    // Desktop: up to 78% of the width and 84% of the height. Phones: 88% / 60%.
    const boxW = b.boxMaxX - b.boxMinX;
    // Phones: sized by the front face (the wordmark), which fills the width; the box's
    // right side runs off the screen edge.
    const frontW = b.frontMaxX - b.frontMinX;
    const k = narrow
      ? Math.min((vw - 16) / frontW, (0.72 * vh) / (b.maxY - b.minY))
      : Math.min((0.78 * vw) / boxW, (0.84 * vh) / (b.maxY - b.minY));
    // …shifted 5% left: the folders rise up and to the right, so a centred front looks right-heavy
    const tx = narrow ? vw / 2 - ((b.frontMinX + b.frontMaxX) / 2) * k - vw * 0.05 : vw / 2 - ((b.boxMinX + b.boxMaxX) / 2) * k;
    const ty = vh / 2 - ((b.minY + b.maxY) / 2) * k;
    const line = ty + b.groundTop * k - vh * 0.015;
    return { k, tx, ty, w: vw, h: vh, line };
  }, [vp, scene, mode, narrow]);

  // ---- intro (first visit only, skippable) ----
  const [intro, setIntro] = useState(false);
  const [touched, setTouched] = useState(false);
  const booted = useRef(false);
  useEffect(() => {
    if (!vp || booted.current) return;
    booted.current = true;
    if ((pathname !== "/" && pathname !== "") || reduced) return;
    // every load of the box: the table shows, then the box falls in and lands
    setIntro(true);
    const end = () => setIntro(false);
    const t = setTimeout(end, 2900); // fall, land, then the lid comes off
    const skip = () => {
      clearTimeout(t);
      end();
    };
    window.addEventListener("pointerdown", skip, { once: true });
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [vp, pathname, reduced]);

  // ---- open / close choreography ----
  const [phase, setPhase] = useState<Phase>("closed");
  const [doc, setDoc] = useState<FileDoc | null>(null);
  const [lifted, setLifted] = useState<string | null>(null);
  const [hidden, setHidden] = useState<string | null>(null);
  const [receded, setReceded] = useState(false);
  const [instant, setInstant] = useState(false);
  const [noTrans, setNoTrans] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  /** the folder in flight: starts exactly where the folder in the box is, tab and outline included */
  const [flight, setFlight] = useState<{
    color: string;
    w: number;
    h: number;
    from: string;
    tab: { left: number; width: number; height: number; boxed: number; px: number; text?: number } | null;
    label: string;
    prefix?: string;
    /** the counter-stretch for the name on its tab, at the start */
    g: { gx: number; gy: number };
  } | null>(null);
  const flightTab = useRef<HTMLDivElement>(null);
  const flightEl = useRef<HTMLDivElement>(null);
  const cardEls = useRef(new Map<string, SVGGElement>());
  const navBtns = useRef(new Map<string, HTMLButtonElement>());
  const scroller = useRef<HTMLDivElement>(null);
  const fromBox = useRef(false);
  const first = useRef(true);

  // true only while the person is using Tab to move between folders
  const tabbing = useRef(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        tabbing.current = true;
        document.documentElement.classList.add("kbd");
      }
    };
    const pointer = () => {
      tabbing.current = false;
      document.documentElement.classList.remove("kbd");
      setFocused(null);
    };
    window.addEventListener("keydown", key, true);
    window.addEventListener("pointerdown", pointer, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("pointerdown", pointer, true);
    };
  }, []);

  const registerCard = useCallback((slug: string, el: SVGGElement | null) => {
    if (el) cardEls.current.set(slug, el);
    else cardEls.current.delete(slug);
  }, []);

  const layout = vp ? folderLayout(vp.w, vp.h) : folderLayout(1440, 900);
  const rect = layout.panel;

  /** Screen matrix that maps a W×H div onto the card, lifted out of its slot. */
  const cardMatrix = useCallback(
    (slug: string) => {
      const el = cardEls.current.get(slug);
      if (!el || !fit) return null;
      const [a, b, c, d, e, f] = el.getAttribute("transform")!.slice(7, -1).split(" ").map(Number);
      const w = Number(el.dataset.w);
      const h = Number(el.dataset.h);
      const lift = Number(el.dataset.lift);
      const sl = scroller.current?.scrollLeft ?? 0;
      return new DOMMatrix()
        .translate(fit.tx - sl, fit.ty)
        .scale(fit.k)
        .multiply(new DOMMatrix([a, b, c, d, e, f]))
        .translate(0, -lift)
        // the open folder is the box folder turned a quarter turn clockwise: its top edge
        // (with the tab) becomes the right edge. Maps the open panel onto the card.
        .multiply(new DOMMatrix([0, -h / rect.w, w / rect.h, 0, 0, h]));
    },
    [fit, rect.w, rect.h]
  );

  /** the folder's tab on the open panel's right edge: where it starts and how long it is
      (fractions of the panel's height), and how far it stands out (fractions of its width) */
  const tabFor = useCallback((slug: string) => {
    const el = cardEls.current.get(slug);
    if (!el) return null;
    const h = Number(el.dataset.h);
    const pos = el.dataset.tab;
    const width = scene.tabW;
    const left = pos === "left" ? 0 : pos === "center" ? (1 - width) / 2 : 1 - width;
    const boxed = scene.tabH / h; // how far it stands out while it sits in the box
    const height = layout.tabT / rect.w; // and once open
    // the name's size on screen in the box (measured at rest): the open and flying tab keep it
    const text = labelPx.current.get(slug);
    return { left, width, height, boxed, px: width * rect.h, text };
  }, [rect.h, rect.w, scene.tabH, scene.tabW, layout.tabT]);

  // measure every tab name in the box while it sits at rest (and again once fonts load)
  const labelPx = useRef(new Map<string, number>());
  useEffect(() => {
    if (!fit) return;
    const measure = () => {
      cardEls.current.forEach((el, slug) => {
        const label = el.querySelector<SVGTextElement>(".card-label");
        // in the box drawing's own units, which are screen px: unaffected by the box
        // shrinking and blurring behind an open folder
        const m = label?.getCTM();
        if (label && m) labelPx.current.set(slug, Number(label.getAttribute("font-size")) * Math.hypot(m.c, m.d));
      });
    };
    measure();
    document.fonts?.ready.then(measure);
  }, [fit, scene]);

  // marks the page while a folder is out of the box (phones hide Light / Dark then)
  useEffect(() => {
    document.documentElement.classList.toggle("folder-open", phase !== "closed");
  }, [phase]);

  /** phones: the page travels with the folder. Copies the laid-out pages of the (hidden) open
      folder onto the flying one; fly() fades them in on the way out of the box, out on the way back. */
  const flightPage = useRef<HTMLDivElement>(null);
  const carryPage = useCallback(() => {
    const holder = flightPage.current;
    const view = document.querySelector<HTMLElement>(".fileview");
    const pages = view?.querySelector<HTMLElement>(".fv-pages");
    if (!holder || !view || !pages) return;
    const copy = pages.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("[id]").forEach((e) => !e.closest("svg") && e.removeAttribute("id"));
    holder.style.setProperty("--tab-fs", view.style.getPropertyValue("--tab-fs"));
    holder.replaceChildren(copy);
    // a copy starts unscrolled: put any scrolled mockup back where it was
    const views = pages.querySelectorAll(".phone-view");
    copy.querySelectorAll(".phone-view").forEach((e, i) => (e.scrollTop = views[i].scrollTop));
  }, []);

  useLayoutEffect(() => {
    if (flight && phase === "flying-out") carryPage();
  }, [flight, phase, carryPage]);

  const fly = useCallback(
    (from: DOMMatrix, to: DOMMatrix, duration: number, dir: "in" | "out") =>
      new Promise<void>((res) => {
        const el = flightEl.current;
        if (!el) return res();
        el.style.transform = mstr(from);
        animate(0, 1, {
          duration,
          ease: EASE_INOUT as unknown as [number, number, number, number],
          onUpdate: (t) => {
            const mt = lerpM(from, to, t);
            el.style.transform = mstr(mt);
            // the folder grows as it flies; the name on its tab is held at its own size by a
            // smooth counter-transform (no re-layout), keeping the folder's turn and slant
            const g = counter(mt);
            el.style.setProperty("--gx", String(g.gx));
            el.style.setProperty("--gy", String(g.gy));
            const page = flightPage.current;
            if (page) {
              const p = dir === "in" ? t : 1 - t;
              page.style.opacity = String(Math.min(1, Math.max(0, (p - 0.05) / 0.4)));
            }
            // the tab eases between its height in the box and its height when open
            const tab = flightTab.current;
            if (tab) {
              const a = Number(tab.dataset.boxed);
              const b = Number(tab.dataset.open);
              const k = dir === "in" ? t : 1 - t;
              tab.style.width = `${(a + (b - a) * k) * 100}%`;
            }
          },
          onComplete: () => res(),
        });
      }),
    []
  );

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  // reconcile the URL with what's on screen whenever we're at rest
  useEffect(() => {
    if (!vp || !fit) return;
    if (phase !== "closed" && phase !== "open") return;
    const isFirst = first.current;
    first.current = false;

    // direct load of a file route: box already blurred, file already open
    if (target && phase === "closed" && isFirst) {
      setInstant(true);
      setNoTrans(true);
      setDoc(target);
      setHidden(target.slug);
      setReceded(true);
      setPhase("open");
      setTimeout(() => setNoTrans(false), 60);
      return;
    }

    if (target && phase === "closed") {
      (async () => {
        setDoc(target);
        setTouched(true);
        if (reduced) {
          setInstant(true);
          setReceded(true);
          setHidden(target.slug);
          setPhase("open");
          return;
        }
        setInstant(false);
        setPhase("lifting");
        setLifted(target.slug);
        await wait(250);
        const from = cardMatrix(target.slug);
        const to = new DOMMatrix().translate(rect.x, rect.y);
        setFlight({ color: target.color, w: rect.w, h: rect.h, from: from ? mstr(from) : "none", g: from ? counter(from) : { gx: 1, gy: 1 }, tab: tabFor(target.slug), label: target.label, prefix: target.prefix });
        setHidden(target.slug);
        setReceded(true);
        setPhase("flying-in");
        await wait(16);
        if (layout.vertical) carryPage();
        if (from) await fly(from, to, 0.8, "in");
        setPhase("open");
        setFlight(null);
      })();
      return;
    }

    if (target && phase === "open" && doc && target.slug !== doc.slug) {
      // moved straight between files via history: swap in place
      setDoc(target);
      setLifted(target.slug);
      setHidden(target.slug);
      return;
    }

    if (!target && phase === "open" && doc) {
      (async () => {
        const slug = doc.slug;
        setPhase("closing");
        if (reduced) {
          await wait(200);
          setReceded(false);
          setDoc(null);
          setHidden(null);
          setLifted(null);
          setInstant(false);
          setPhase("closed");
          navBtns.current.get(slug)?.focus({ preventScroll: true });
          return;
        }
        if (!layout.vertical) await wait(640); // the cover closes over the pages first
        const to = cardMatrix(slug);
        const from = new DOMMatrix().translate(rect.x, rect.y);
        setFlight({ color: doc.color, w: rect.w, h: rect.h, from: mstr(from), g: counter(from), tab: tabFor(slug), label: doc.label, prefix: doc.prefix });
        setLifted(slug);
        setPhase("flying-out");
        setReceded(false);
        await wait(16);
        if (to) await fly(from, to, 0.3, "out");
        setHidden(null);
        setFlight(null);
        setDoc(null);
        await wait(16);
        setLifted(null); // slides back down into its slot with a small settle
        setPhase("closed");
        navBtns.current.get(slug)?.focus({ preventScroll: true });
      })();
    }
  }, [target, phase, vp, fit, doc, reduced, instant, cardMatrix, fly, carryPage, layout.vertical, rect.x, rect.y, rect.w, rect.h]);

  const open = useCallback(
    (slug: string) => {
      const f = files.find((x) => x.slug === slug);
      if (!f) return;
      if (v2) {
        // open the scrolling case study; non-work folders keep their normal route
        router.push(f.compartment === "work" ? `/v2/work/${slug}` : f.route);
        return;
      }
      if (phase !== "closed") return;
      fromBox.current = true;
      setTouched(true);
      router.push(f.route, { scroll: false });
    },
    [files, phase, router, v2]
  );

  const close = useCallback(() => {
    if (phase !== "open") return;
    if (fromBox.current) {
      fromBox.current = false;
      router.back();
    } else router.push("/", { scroll: false });
  }, [phase, router]);

  // ---- idle: after 5s, the featured card lifts once ----
  const [idle, setIdle] = useState<string | null>(null);
  const idleDone = useRef(false);
  useEffect(() => {
    if (idleDone.current || phase !== "closed" || intro) return;
    const featured = files.find((f) => f.featured)?.slug ?? null;
    let t = setTimeout(fire, 5000);
    function fire() {
      idleDone.current = true;
      setIdle(featured);
      setTimeout(() => setIdle(null), 1400);
    }
    const reset = () => {
      clearTimeout(t);
      if (!idleDone.current) t = setTimeout(fire, 5000);
    };
    window.addEventListener("pointermove", reset);
    window.addEventListener("keydown", reset);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointermove", reset);
      window.removeEventListener("keydown", reset);
    };
  }, [phase, intro, files]);

  const onCardHover = useCallback((slug: string) => {
    setTouched(true);
    // preload the file's first image, if it has a real one
    const f = files.find((x) => x.slug === slug);
    const img = f?.pages.flat().find((b) => b.kind === "image" && b.tone.startsWith("/"));
    if (img && img.kind === "image") new Image().src = img.tone;
  }, [files]);

  const busy = phase !== "closed" && phase !== "open";

  // on a scrolling case-study page the box is not shown; that page covers the viewport
  if (v2Study) return null;

  return (
    <>
      <main className={`stage ${mode} ${busy ? "busy" : ""}`}>
        <h1 className="sr-only">Alanna&rsquo;s Portfolio</h1>
        <nav aria-label="Files" className="sr-only-nav">
          <ul>
            {files.map((f) => (
              <li key={f.slug}>
                <button
                  ref={(el) => {
                    if (el) navBtns.current.set(f.slug, el);
                  }}
                  onFocus={(e) => {
                    // ring only while moving through folders with Tab — never after a click
                    setFocused(tabbing.current ? f.slug : null);
                    setTouched(true);
                  }}
                  onBlur={() => setFocused(null)}
                  onClick={() => open(f.slug)}
                  aria-label={f.label === f.title ? f.title : `${f.label.replace("…", "...")} — ${f.title}`}
                >
                  {f.title}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div
          className={`scene ${receded && !reduced ? "receded" : ""} ${receded && reduced ? "dimmed" : ""} ${
noTrans ? "no-trans" : ""
          } ${phase === "flying-out" || phase === "closing" ? "fast" : ""}`}
          aria-hidden="true"
        >
          <div className="table-surface" style={fit ? { top: fit.line } : undefined}>
            {/* the table edge is drawn as an SVG line, like the box, so it renders at the same weight */}
            <svg className="table-edge" width="100%" height="4" aria-hidden="true">
              <line x1="0" x2="100%" y1="0" y2="0" stroke="var(--ink)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <div className="scroller" ref={scroller}>
            {fit && (
              <>
                <FileBox
                  scene={scene}
                  k={fit.k}
                  tx={fit.tx}
                  ty={fit.ty}
                  width={fit.w}
                  height={fit.h}
                  intro={intro}
                  focused={focused}
                  lifted={lifted}
                  hidden={hidden}
                  idle={idle}
                  onCard={open}
                  onCardHover={onCardHover}
                  registerCard={registerCard}
                />
              </>
            )}
          </div>
        </div>

      </main>

      {flight && (
        <div
          ref={flightEl}
          className="flight"
          style={{ width: flight.w, height: flight.h, background: `var(--file-${flight.color})`, transform: flight.from, "--gx": flight.g.gx, "--gy": flight.g.gy } as React.CSSProperties}
          aria-hidden="true"
        >
          {layout.vertical && (
            <div ref={flightPage} className="flight-page vertical" style={{ opacity: phase === "flying-out" ? 1 : 0 }} />
          )}
          {flight.tab && (
            <div
              ref={flightTab}
              className="flight-tab"
              data-boxed={flight.tab.boxed}
              data-open={flight.tab.height}
              style={{
                top: `${flight.tab.left * 100}%`,
                height: `${flight.tab.width * 100}%`,
                width: `${(phase === "flying-out" ? flight.tab.height : flight.tab.boxed) * 100}%`,
                background: `var(--file-${flight.color})`,
              }}
            >
              <TabLabel prefix={flight.prefix} text={flight.label} width={flight.tab.px} base={flight.tab.text} />
            </div>
          )}
        </div>
      )}

      {doc && (
        <FileView
          key={doc.slug}
          doc={doc}
          all={files}
          rect={rect}
          spread={layout.spread}
          vertical={layout.vertical}
          revealed={phase === "open" || phase === "closing"}
          closing={phase === "closing" ? "fade" : phase === "flying-out" ? "gone" : false}
          instant={instant}
          tab={tabFor(doc.slug)}
          onClose={close}
        />
      )}
    </>
  );
}
