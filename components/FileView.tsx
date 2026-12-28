"use client";

import { AnimatePresence, motion, type Variants } from "framer-motion";
import { useRouter } from "next/navigation";
import { createContext, Fragment, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { seeded } from "@/lib/iso";
import { Block, FileColor, FileDoc, isDark } from "@/lib/types";
import { TabLabel } from "./TabLabel";
import ScrollMock, { hasMock } from "./ScrollMock";
import StorePhone from "./StorePhone";

export type Rect = { x: number; y: number; w: number; h: number };

/** lets any figure deep in the tree open the full-screen viewer */
const ZoomCtx = createContext<((src: string, caption: string, scroll?: boolean, ar?: number) => void) | null>(null);

/** full-screen view of a single figure; click the backdrop or press Esc to close.
    A scrollable phone / laptop mock is re-rendered larger (and still scrolls inside). */
function Lightbox({ src, caption, scroll, ar, onClose }: { src: string; caption: string; scroll: boolean; ar: number; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const laptop = ar >= 1.2;
  return (
    <motion.div
      className="lightbox"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={caption || "Enlarged view"}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      <motion.figure
        className="lightbox-inner"
        onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.96 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.98 }}
        transition={{ duration: 0.2, ease: [0.2, 0, 0.2, 1] }}
      >
        {scroll ? (
          <div
            className="lightbox-mock"
            style={{ aspectRatio: String(ar), ...(laptop ? { width: "min(92vw, 1100px)" } : { height: "min(84vh, 860px)" }) }}
          >
            {hasMock(src) ? <ScrollMock src={src} label={caption} /> : <StorePhone src={src} label={caption} />}
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={caption} />
        )}
        {caption && <figcaption>{caption}</figcaption>}
      </motion.figure>
      <button type="button" className="lightbox-close" onClick={onClose} aria-label="Close">
        ✕
      </button>
    </motion.div>
  );
}

type Sheet = {
  key: string;
  color: FileColor;
  label: string;
  blocks: Block[];
  annotate?: string;
  stamp: string;
  email?: string;
  linkedin?: string;
  /** type size (px) when a page is shrunk to fit */
  fontSize?: number;
  /** which column of the written page this sheet shows */
  col?: number;
  /** `<!-- page: cover -->`: on desktop this page sits inside the folder's cover */
  cover?: boolean;
};

/** gap between columns: wider than the side margins so the next page never peeks in */
const COL_GAP = 120;
/** pages sit inside the folder: inset from its edges, with room for the stack to peek out */
const STEP = 6; // offset of each page behind the front one
/** how long a page takes to turn over, ms (matches the CSS transition) */
const FLIP_MS = 750;
/** delay between pages when starting over, ms */
const START_OVER_GAP = 110;
const pagesBox = (r: Rect) => {
  const inset = r.w < 600 ? 10 : 18;
  return { inset, w: r.w - inset * 2 - STEP * 2, h: r.h - inset * 2 - STEP * 2 };
};
/** smallest type a reference may shrink to, in px */
const MIN_FIT = 13;
// a phone page is half the screen, so a long quote needs smaller type to keep to one page
const MIN_FIT_PHONE = 11;

const LIGHT: FileColor[] = ["pink", "orange", "yellow", "sage", "coral"];
const DARK: FileColor[] = ["slate", "plum", "forest"];

/** `**bold**` inside a paragraph or list item becomes <strong>: the lead-in a scanner reads first. */
/** inline formatting: **bold** and [links](https://…), which open in a new tab */
function rich(text: string, arrow = false) {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (link)
      return (
        <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer">
          {link[1]}
          {arrow && (
            <svg className="out-arrow" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M1.2 8.8 8.6 1.4M2.6 1.4h6v6" />
            </svg>
          )}
        </a>
      );
    return part;
  });
}

/** Build the stack of sheets for a file. */
function sheetsFor(doc: FileDoc, all: FileDoc[]): Sheet[] {
  const stamp = doc.title;
  const rnd = seeded(doc.slug + "-pages");
  let prev = doc.color;
  return doc.pages.map((blocks, i) => {
    let color = doc.color;
    if (i > 0 && doc.color !== "white") {
      // alternate light/dark so the fanned stack has rhythm, never repeating a neighbour
      const pool = (isDark(prev) ? LIGHT : DARK).filter((c) => c !== prev);
      color = pool[Math.floor(rnd() * pool.length)];
    }
    prev = color;
    return {
      key: `${doc.slug}-${i}`,
      color,
      cover: doc.pageLabels[i] === "cover",
      label: (doc.pageLabels[i] === "cover" ? null : doc.pageLabels[i]) ?? (doc.pages.length > 1 ? `${doc.label} · ${i + 1}/${doc.pages.length}` : doc.label),
      blocks,
      annotate: i === 0 ? doc.annotate : undefined,
      stamp,
      email: doc.email,
      linkedin: doc.linkedin,
    };
  });
}

const reveal: Variants = {
  hidden: { opacity: 0, filter: "blur(10px)", y: 14 },
  show: (i: number) => ({
    opacity: 1,
    filter: "blur(0px)",
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: i * 0.06 },
  }),
};

function scribblePath(seed: string) {
  const r = seeded(seed);
  const pts: string[] = [];
  const turns = 1.15;
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI * 0.8 + (i / n) * Math.PI * 2 * turns;
    const wob = 1 + (r() - 0.5) * 0.12;
    const x = 50 + Math.cos(a) * 48 * wob;
    const y = 20 + Math.sin(a) * 18 * wob + (i / n) * 3;
    pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return "M" + pts.join("L");
}

function Annotated({ text, word, delay }: { text: string; word?: string; delay: number }) {
  if (!word) return <>{text}</>;
  const i = text.toLowerCase().indexOf(word.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <em className="annot">
        {text.slice(i, i + word.length)}
        <svg viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true">
          <path d={scribblePath(word)} pathLength={1} style={{ animationDelay: `${delay}ms` }} />
        </svg>
      </em>
      {text.slice(i + word.length)}
    </>
  );
}

function Stamp({ text, delay }: { text: string; delay: number }) {
  const id = useMemo(() => "stamp-" + text.replace(/\W+/g, "-").toLowerCase(), [text]);
  return (
    <svg className="stamp" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <path id={id} d="M60 60 m-42 0 a42 42 0 1 1 84 0 a42 42 0 1 1 -84 0" />
      </defs>
      <circle cx="60" cy="60" r="54" pathLength={1} style={{ animationDelay: `${delay}ms` }} />
      <circle cx="60" cy="60" r="30" pathLength={1} style={{ animationDelay: `${delay + 120}ms` }} />
      <text style={{ animationDelay: `${delay + 200}ms` }}>
        <textPath href={`#${id}`}>{(text + " · ").repeat(3).toUpperCase()}</textPath>
      </text>
    </svg>
  );
}

function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="copy-wrap">
      <a className="tbtn" href={`mailto:${email}`}>
        {email}
      </a>{" "}
      <button
        className="tbtn swap"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(email);
          } catch {}
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }}
        aria-live="polite"
      >
        <span className={copied ? "out" : "in"}>[ copy email ]</span>
        <span className={copied ? "in" : "out"} aria-hidden={!copied}>
          [ copied ✓ ]
        </span>
      </button>
    </span>
  );
}

/** Two screens in the same spot, one showing at a time. Opens on After, the finished work. */
function BeforeAfter({ items }: { items: { src: string; caption: string; ar: number }[] }) {
  const [on, setOn] = useState(1);
  const openZoom = useContext(ZoomCtx);
  return (
    <>
      <div className="ba-stack">
        {items.map((f, i) => (
          <figure key={f.src} className={`fig ${on === i ? "" : "off"}`} inert={on !== i} style={{ "--ar": f.ar } as React.CSSProperties}>
            <StorePhone src={f.src} label={f.caption} onEnlarge={() => openZoom?.(f.src, f.caption, true, f.ar)} />
          </figure>
        ))}
      </div>
      <div className="ba-switch" role="group" aria-label="Compare designs">
        {["Before", "After"].map((name, i) => (
          <Fragment key={name}>
            {i > 0 && <span aria-hidden="true">/</span>}
            <button type="button" className={on === i ? "on" : ""} aria-pressed={on === i} onClick={() => setOn(i)}>
              {name}
            </button>
          </Fragment>
        ))}
      </div>
    </>
  );
}

function SheetBody({ s, animate, labelId, measure }: { s: Sheet; animate: boolean; labelId?: string; measure?: boolean }) {
  const openZoom = useContext(ZoomCtx);
  let i = 0;
  const n = s.blocks.length + 1;
  const drawDelay = n * 60 + 700 + 150;
  const M = animate ? motion.div : "div";
  const mp = (idx: number) =>
    animate ? { variants: reveal, initial: "hidden", animate: "show", custom: idx } : {};
  return (
    <>
      <M className="sheet-label" {...mp(i++)}>
        <h2 id={labelId} tabIndex={-1}>
          {s.label}
        </h2>
      </M>
      <div
        className={`sheet-body ${s.key.startsWith("resume-") ? "bullets" : ""}`}
        lang="en"
        style={{ fontSize: s.fontSize, columnGap: COL_GAP, transform: s.col ? `translateX(calc(${-s.col} * (100% + ${COL_GAP}px)))` : undefined }}
      >
        {s.blocks.map((b, bi) => {
          const props = mp(i++);
          switch (b.kind) {
            case "p":
              return (
                <M key={bi} className="p" {...props}>
                  <p>{rich(b.text)}</p>
                </M>
              );
            case "h":
              return (
                <M key={bi} {...props}>
                  <h3>{rich(b.text, true)}</h3>
                </M>
              );
            case "list":
              return (
                <M key={bi} {...props}>
                  {/* a list of nothing but links: no bullets, an arrow after each */}
                  <ul className={b.items.every((it) => /^\[[^\]]+\]\([^)]+\)$/.test(it)) ? "links" : undefined}>
                    {b.items.map((it) => (
                      <li key={it} className={it.startsWith("  ") ? "sub" : undefined}>{rich(it.trim(), /^\[[^\]]+\]\([^)]+\)$/.test(it))}</li>
                    ))}
                  </ul>
                </M>
              );
            case "image":
              return (
                <M key={bi} className="img" {...props}>
                  {b.tone.startsWith("/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.tone} alt={b.caption} />
                  ) : (
                    <div className="img-block" style={{ background: `var(--file-${b.tone})` }} role="img" aria-label={b.caption} />
                  )}
                  <span className="caption">{b.caption}</span>
                </M>
              );
            case "figures": {
              if (b.toggle && !measure)
                return (
                  <M key={bi} className="figs fill before-after" style={{ "--sum": b.items[0].ar, "--n": 1 } as React.CSSProperties} {...props}>
                    <BeforeAfter items={b.items} />
                  </M>
                );
              const sum = b.items.reduce((t, f) => t + f.ar, 0);
              return (
                <M key={bi} className={`figs ${b.fill ? "fill" : ""} ${b.wide ? "wide" : ""}`} style={{ "--sum": sum, "--n": b.items.length } as React.CSSProperties} {...props}>
                  {b.items.map((f) => (
                    <figure key={f.src} className={`fig ${f.src.startsWith("/about/") ? "portrait" : ""}`} style={{ "--ar": f.ar } as React.CSSProperties}>
                      {measure ? (
                        <div className="fig-media" />
                      ) : f.scroll ? (
                        hasMock(f.src) ? (
                          <ScrollMock src={f.src} label={f.caption} onEnlarge={() => openZoom?.(f.src, f.hideCaption ? "" : f.caption, true, f.ar)} />
                        ) : (
                          <StorePhone src={f.src} label={f.caption} onEnlarge={() => openZoom?.(f.src, f.hideCaption ? "" : f.caption, true, f.ar)} />
                        )
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          className={`fig-media zoomable ${f.opaque ? "framed" : ""}`}
                          src={f.src}
                          alt={f.caption}
                          loading="lazy"
                          role="button"
                          tabIndex={0}
                          aria-label={`${f.caption || "Image"} — click to enlarge`}
                          onClick={(e) => {
                            e.stopPropagation();
                            openZoom?.(f.src, f.hideCaption ? "" : f.caption);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              openZoom?.(f.src, f.hideCaption ? "" : f.caption);
                            }
                          }}
                        />
                      )}
                      {!f.hideCaption && <figcaption className="caption">{f.caption}</figcaption>}
                    </figure>
                  ))}
                </M>
              );
            }
            case "cite":
              return (
                <M key={bi} className="cite" {...props}>
                  <p className="cite-name">{b.name}</p>
                  <p className="cite-role">{b.role}</p>
                </M>
              );
            case "contacts":
              return (
                <M key={bi} {...props}>
                  <div className="contacts">
                    {s.email && (
                      <p>
                        Email:{" "}
                        <a href={`mailto:${s.email}`}>
                          {s.email}
                          <svg className="out-arrow" viewBox="0 0 10 10" aria-hidden="true">
                            <path d="M1.2 8.8 8.6 1.4M2.6 1.4h6v6" />
                          </svg>
                        </a>
                      </p>
                    )}
                    {s.linkedin && (
                      <p>
                        LinkedIn:{" "}
                        <a href={`https://www.${s.linkedin}`} target="_blank" rel="noopener noreferrer">
                          {s.linkedin}
                          <svg className="out-arrow" viewBox="0 0 10 10" aria-hidden="true">
                            <path d="M1.2 8.8 8.6 1.4M2.6 1.4h6v6" />
                          </svg>
                        </a>
                      </p>
                    )}
                  </div>
                </M>
              );
            case "copy-email":
              return (
                <M key={bi} {...props}>
                  <CopyEmail email={s.email ?? "hello@example.com"} />
                </M>
              );
          }
        })}
      </div>
    </>
  );
}

const firstPara = (blocks: Block[]) => blocks.findIndex((b) => b.kind === "p" && true);

export function FileView({
  doc,
  all,
  rect,
  spread,
  vertical,
  revealed,
  closing,
  instant,
  tab,
  onClose,
}: {
  doc: FileDoc;
  all: FileDoc[];
  /** the folder's back panel: where it lands, with its tab and pages */
  rect: Rect;
  /** both panels once the cover is open */
  spread: Rect;
  /** phones: the folder opens top-to-bottom instead of side to side */
  vertical: boolean;
  revealed: boolean;
  closing: false | "fade" | "gone";
  instant: boolean;
  tab: { left: number; width: number; height: number; px: number; text?: number } | null;
  onClose: () => void;
}) {
  const router = useRouter();
  // pages as written; each is then split wherever its content would run past the page
  // (desktop: a "cover" page is not one of them, it is printed inside the cover, facing page 1)
  const everyPage = useMemo(() => sheetsFor(doc, all), [doc, all]);
  const written = useMemo(() => (vertical ? everyPage : everyPage.filter((p) => !p.cover)), [everyPage, vertical]);
  const inside = vertical ? undefined : everyPage.find((p) => p.cover);
  const box = pagesBox(rect);
  const measurer = useRef<HTMLDivElement>(null);
  const [cuts, setCuts] = useState<number[] | null>(null);
  const [fit, setFit] = useState<(number | undefined)[]>([]);
  const [zoom, setZoom] = useState<{ src: string; caption: string; scroll: boolean; ar: number } | null>(null);
  const openZoom = useCallback((src: string, caption: string, scroll = false, ar = 1) => setZoom({ src, caption, scroll, ar }), []);
  const [fontsTick, setFontsTick] = useState(0);
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => live && setFontsTick((n) => n + 1));
    return () => {
      live = false;
    };
  }, []);
  // each written page is laid out in columns exactly one page wide: every column is a page
  useLayoutEffect(() => {
    const m = measurer.current;
    if (!m) return;
    const sizes: (number | undefined)[] = [];
    const next = written.map((_, si) => {
      const body = m.children[si]?.querySelector<HTMLElement>(".sheet-body");
      if (!body) return 1;
      // body copy is one size everywhere: a page that runs long continues on the next page
      const step = body.clientWidth + COL_GAP;
      return Math.max(1, Math.round((body.scrollWidth + COL_GAP) / step));
    });
    setCuts((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    setFit((prev) => (JSON.stringify(prev) === JSON.stringify(sizes) ? prev : sizes));
  }, [written, box.w, box.h, fontsTick, vertical]);
  const sheets = useMemo(() => {
    if (!cuts) return written;
    return written.flatMap((w, si) =>
      Array.from({ length: cuts[si] ?? 1 }, (_, col) => ({ ...w, key: `${w.key}-${col}`, col, fontSize: fit[si] }))
    );
  }, [written, cuts, fit]);

  // desktop sheets are printed on both sides: page 1 alone, then 2 | 3, 4 | 5 …
  // phones show one page at a time, so their sheets have blank backs
  const leaves = useMemo<{ front: Sheet; back?: Sheet }[]>(
    () =>
      vertical
        ? sheets.map((front) => ({ front }))
        : Array.from({ length: Math.ceil(sheets.length / 2) }, (_, k) => ({ front: sheets[2 * k], back: sheets[2 * k + 1] })),
    [sheets, vertical]
  );
  /** how many sheets have been turned over to the other side of the folder */
  const [turned, setTurned] = useState(0);
  /** the page that is mid-flip, drawn above everything until it lands */
  const [moving, setMoving] = useState<number[]>([]);
  const [coverOpen, setCoverOpen] = useState(false);
  // on a direct load the folder appears already open; animation is switched on just after
  const [armed, setArmed] = useState(!instant);
  useEffect(() => {
    if (armed || !coverOpen) return;
    const t = setTimeout(() => setArmed(true), 50);
    return () => clearTimeout(t);
  }, [armed, coverOpen]);
  const root = useRef<HTMLDivElement>(null);
  const labelId = `file-label-${doc.slug}`;
  const n = sheets.length;
  /** the most sheets that can be turned before there is nothing more to read */
  const last = vertical ? n - 1 : Math.floor(n / 2);
  const showing = vertical || turned === 0 ? `${turned + 1}` : 2 * turned + 1 <= n ? `${2 * turned}–${2 * turned + 1}` : `${2 * turned}`;

  useEffect(() => setTurned(0), [sheets, vertical]);

  // the cover opens from the spine once the folder has landed, and shuts again on close
  useEffect(() => {
    if (closing) return setCoverOpen(false);
    if (!revealed) return;
    const t = setTimeout(() => setCoverOpen(true), instant ? 0 : 60);
    return () => clearTimeout(t);
  }, [revealed, closing, instant]);

  // focus the page heading (hidden, for screen readers) when revealed or turned
  useEffect(() => {
    if (revealed) root.current?.querySelector<HTMLElement>(`#${CSS.escape(labelId)}`)?.focus({ preventScroll: true });
  }, [revealed, labelId, turned]);

  /** turn one page; it is drawn above everything while it travels */
  const turn = useCallback((idx: number, to: number) => {
    setMoving((m) => [...m, idx]);
    setTurned(to);
    setTimeout(() => setMoving((m) => m.filter((x) => x !== idx)), FLIP_MS);
  }, []);
  const flip = useCallback(
    (dir: "next" | "prev") => {
      if (moving.length) return;
      if (dir === "next" && turned >= last) return;
      if (dir === "prev" && turned <= 0) return;
      if (dir === "next") turn(turned, turned + 1);
      else turn(turned - 1, turned - 1);
    },
    [moving.length, turned, last, turn]
  );
  /** from the last page: flip every page back, one after another, to the first */
  const startOver = useCallback(() => {
    if (moving.length || turned === 0) return;
    for (let k = turned - 1; k >= 0; k--) {
      setTimeout(() => turn(k, k), (turned - 1 - k) * START_OVER_GAP);
    }
  }, [moving.length, turned, turn]);

  // move to the next / previous folder, in the box's front-to-back order (wraps around)
  const folderNav = useMemo(() => [...all].sort((a, b) => b.order - a.order), [all]);
  const gotoFolder = useCallback(
    (dir: 1 | -1) => {
      const i = folderNav.findIndex((f) => f.slug === doc.slug);
      if (i < 0 || folderNav.length < 2) return;
      const next = folderNav[(i + dir + folderNav.length) % folderNav.length];
      if (next && next.slug !== doc.slug) router.push(next.route);
    },
    [folderNav, doc.slug, router]
  );
  // enlarge the image on the page in view, if it has one
  const focusImage = useCallback(() => {
    root.current?.querySelector<HTMLElement>(".sheet.front .face-front:not([inert]) .fig-media.zoomable")?.click();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (zoom) return; // the full-screen viewer handles its own keys (Esc closes it)
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") flip("next");
      else if (e.key === "ArrowLeft") flip("prev");
      else if (e.key === "ArrowDown") vertical ? flip("next") : gotoFolder(1);
      else if (e.key === "ArrowUp") vertical ? flip("prev") : gotoFolder(-1);
      else if (e.key === "f" || e.key === "F") focusImage();
      else if (e.key === "Tab" && root.current) {
        const f = Array.from(root.current.querySelectorAll<HTMLElement>(".fv-inside:not([inert]) a, .face:not([inert]) a, .face:not([inert]) button, .controls button, .face:not([inert]) h2[tabindex]"));
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        } else if (!root.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, flip, zoom, vertical, gotoFolder, focusImage]);

  // geometry, in the spread's own coordinates
  const back = { x: rect.x - spread.x, y: rect.y - spread.y }; // the back panel
  const rot = vertical ? "rotateX" : "rotateY";
  const over = vertical ? -180 : -180; // turned over the spine, toward the viewer
  // pages turn about the spine: the back panel's left edge (desktop) or bottom edge (phones)
  const pageOrigin = vertical ? `50% ${rect.h - box.inset}px` : `${-box.inset}px 50%`;
  const coverOrigin = vertical ? "50% 100%" : "0% 50%";
  const pageTransform = (i: number) => {
    const isTurned = i < turned;
    const depth = Math.min(isTurned ? turned - 1 - i : i - turned, 2); // a small stack, up to 3 deep
    const dx = isTurned && !vertical ? -depth * STEP : depth * STEP;
    const dy = depth * STEP;
    return `translate(${dx}px, ${dy}px) perspective(2200px) ${rot}(${isTurned ? over : 0}deg)`;
  };

  return (
    <ZoomCtx.Provider value={openZoom}>
    <div
      ref={root}
      className={`fileview ${revealed ? "revealed" : ""} ${closing ? `closing ${closing}` : ""} ${instant ? "instant" : ""} ${vertical ? "vertical" : ""} ${armed ? "" : "no-anim"}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelId}
      style={tab?.text ? ({ "--tab-fs": `${tab.text}px` } as React.CSSProperties) : undefined}
    >
      <div className="fv-backdrop" onClick={onClose} />
      {/* invisible copy of every written page at the page's size, measured to split pages that overflow */}
      <div ref={measurer} className="fv-measure" style={{ width: box.w, height: box.h }} aria-hidden="true">
        {written.map((w) => (
          <div key={w.key} className={`sheet light on-${w.color}`} style={{ width: box.w, height: box.h }}>
            <div className="sheet-scroll">
              <SheetBody s={w} animate={false} measure />
            </div>
          </div>
        ))}
      </div>
      <div className="fv-stack" style={{ left: spread.x, top: spread.y, width: spread.w, height: spread.h }}>
        {/* the folder's back: its tab, and the pages it holds */}
        <div className="fv-back" style={{ left: back.x, top: back.y, width: rect.w, height: rect.h }}>
          {tab && (
            <div
              className="fv-tab"
              style={{ top: `${tab.left * 100}%`, height: `${tab.width * 100}%`, width: tab.height * rect.w }}
            >
              <TabLabel prefix={doc.prefix} text={doc.label} width={tab.px} base={tab.text} endRoom={tab.height * rect.w + 8} />
              {/* the X at the end of the tab closes the folder */}
              <button className="tab-close" onClick={onClose} aria-label="Close file" style={{ height: tab.height * rect.w }}>
                {/* as tall as the name's capitals */}
                <svg viewBox="0 0 10 10" width={(tab.text ?? 22) * 0.72} height={(tab.text ?? 22) * 0.72} aria-hidden="true">
                  <path d="M0 0 L10 10 M10 0 L0 10" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" fill="none" />
                </svg>
              </button>
            </div>
          )}
          <div className="fv-folder" aria-hidden="true" />
          <div className="fv-pages" style={{ left: box.inset, top: box.inset, width: box.w, height: box.h }}>
            {leaves.map(({ front: s, back: b }, i) => {
              const isFront = i === turned;
              const isTurned = i < turned;
              const backShows = !!b && i === turned - 1; // the left-hand page of the spread
              const frontLabelled = isFront && (vertical || turned === 0);
              return (
                <section
                  key={s.key}
                  className={`sheet ${isFront ? "front" : "behind"} ${isTurned ? "turned" : ""} light on-${s.color}`}
                  style={{
                    transform: pageTransform(i),
                    transformOrigin: pageOrigin,
                    // pages waiting on the right stack under the front one; turned pages stack
                    // on the other side, newest on top; the page in flight is above everything
                    zIndex: moving.includes(i) ? 1000 - i : isTurned ? 500 + i : 100 - (i - turned),
                  }}
                >
                  <div className="face face-front" aria-hidden={!isFront} inert={!isFront}>
                    <div className="sheet-scroll">
                      <SheetBody s={s} animate={false} labelId={frontLabelled ? labelId : undefined} />
                    </div>
                  </div>
                  <div className="face face-back" style={{ transform: `${rot}(180deg)` }} aria-hidden={!backShows} inert={!backShows}>
                    {b && (
                      <div className="sheet-scroll">
                        <SheetBody s={b} animate={false} labelId={backShows ? labelId : undefined} />
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
            <div className="controls light on-white">
              {n > 1 && (
                <div className="pager">
                  {turned > 0 && (
                    <button className="tbtn" onClick={() => flip("prev")} aria-label="Previous page">
                      [ {"<"} prev ]
                    </button>
                  )}
                  <span className="count">
                    {showing}/{n}
                  </span>
                  {turned < last ? (
                    <button className="tbtn" onClick={() => flip("next")} aria-label="Next page">
                      [ next {">"} ]
                    </button>
                  ) : (
                    <button className="tbtn" onClick={startOver} aria-label="Start over from the first page">
                      [ {"<"} start over ]
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
          {/* the front cover: closed over the pages when the folder lands, then swung open from the spine */}
          {/* phones show one panel, so there is nothing to swing open: the folder lands with its page showing */}
          {!vertical && (
            <div
              className={`fv-cover ${coverOpen ? "open" : ""}`}
              style={{ transformOrigin: coverOrigin, transform: `perspective(2200px) ${rot}(${coverOpen ? over : 0}deg)` }}
              aria-hidden={!inside || !coverOpen}
            >
              {inside && (
                <div className="fv-inside" inert={!coverOpen || turned > 0}>
                  <div className="fv-pages" style={{ right: box.inset, top: box.inset, width: box.w, height: box.h }}>
                    <section className={`sheet front light on-${inside.color}`}>
                      <div className="face">
                        <div className="sheet-scroll">
                          <SheetBody s={inside} animate={false} />
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              )}
            </div>
          )}
          {/* the back panel's outline, drawn once above the cover so the spine is a single clean line */}
          <div className="fv-outline" aria-hidden="true" />
        </div>
      </div>
    </div>
    <AnimatePresence>
      {zoom && <Lightbox key="lb" src={zoom.src} caption={zoom.caption} scroll={zoom.scroll} ar={zoom.ar} onClose={() => setZoom(null)} />}
    </AnimatePresence>
    </ZoomCtx.Provider>
  );
}
