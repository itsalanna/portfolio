"use client";

/**
 * Second design option for case studies: a full-page, normally-scrolling,
 * scan-first read. Not wired into the folder spread — reached only at /v2.
 *
 * Shape (from the "easy to scan" brief):
 *  - the result/goal up top, in the deck
 *  - an "At a glance" card: role, team, date, focus
 *  - section headings that can state the finding, short paragraphs
 *  - one strong before/after, images click to enlarge
 */

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { decryptToUrl, deriveKey, encOf, exportKey, importKey, keyWorks, thumbOf } from "@/lib/lockbox";
import { Block, FileDoc, isDark } from "@/lib/types";
import ScrollMock, { hasMock, keepScrollKeys } from "./ScrollMock";
import StorePhone from "./StorePhone";

/** **bold** and [links](https://…) inside a line */
function rich(text: string) {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (link)
      return (
        <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer">
          {link[1]}
        </a>
      );
    return part;
  });
}

/** a heading's visible text, with **bold** and [label](url) reduced to their words */
const plain = (s: string) =>
  s
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .trim();

/** a stable anchor id from a heading's text */
const slugify = (s: string) =>
  plain(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** a leading "Label:" lead-in is shown in all caps (COMPANY:, DESIGN:, …) */
const upLabel = (s: string) =>
  s.replace(/^(\s*)([^:.\n]{1,28}):(\s|$)/, (_m, sp, label, after) => `${sp}${(label as string).toUpperCase()}:${after}`);

/** the fewest columns a flow diagram needs before its entry, boxes or labels would collide */
function flowMinCols(entry: string[], steps: string[], branches: string[]): number {
  const entryLen = entry.join("  *  ").length;
  const boxMax = steps.reduce((m, s) => Math.max(m, s.length + 4), 0);
  const total = branches.reduce((a, b) => a + b.length, 0);
  const labelsMin = total + Math.max(0, branches.length - 1) * 3; // 3-space minimum gap
  return Math.max(entryLen, boxMax, labelsMin, 1);
}

/** Draw a flow diagram as monospace text W columns wide: a separated entry line, centered
 *  step boxes on a shared spine, then branch outcomes spread edge to edge under a full-width
 *  rule. Redrawing at the column's width keeps the whole chart balanced at any size. */
function buildFlow(entry: string[], steps: string[], branches: string[], W: number): string {
  const mid = Math.floor(W / 2);
  const pad = (n: number) => " ".repeat(Math.max(0, n));
  const centered = (s: string) => pad(mid - Math.floor(s.length / 2)) + s;
  const spine = pad(mid) + "\u2502"; // │
  const lines: string[] = [];

  lines.push(centered(entry.join("  *  ")));
  steps.forEach((text) => {
    lines.push(spine);
    lines.push(pad(mid) + "\u25bc"); // ▼
    const dashes = "\u2500".repeat(text.length + 2);
    const lead = pad(mid - Math.floor((text.length + 4) / 2));
    lines.push(lead + "\u250c" + dashes + "\u2510"); // ┌─┐
    lines.push(lead + "\u2502 " + text + " \u2502"); // │ text │
    lines.push(lead + "\u2514" + dashes + "\u2518"); // └─┘
  });
  lines.push(spine);

  const lens = branches.map((b) => b.length);
  const total = lens.reduce((a, b) => a + b, 0);
  const gap = branches.length > 1 ? (W - total) / (branches.length - 1) : 0;
  const lefts: number[] = [];
  for (let i = 0, acc = 0; i < branches.length; i++) {
    lefts.push(Math.round(acc));
    acc += lens[i] + gap;
  }
  const rule = new Array(W).fill("\u2500"); // ─
  rule[mid] = "\u2534"; // ┴
  lefts.forEach((l, i) => {
    const c = l + Math.floor(lens[i] / 2);
    if (c >= 0 && c < W) rule[c] = c === mid ? "\u253c" : "\u252c"; // ┼ / ┬
  });
  lines.push(rule.join(""));

  const row = new Array(W).fill(" ");
  branches.forEach((b, i) =>
    [...b].forEach((ch, k) => {
      const c = lefts[i] + k;
      if (c >= 0 && c < W) row[c] = ch;
    })
  );
  lines.push(row.join("").replace(/\s+$/, ""));

  return lines.join("\n");
}

type Zoom = { src: string; caption: string; scroll: boolean; ar: number } | null;

type FigItem = { caption: string; src: string; ar: number; opaque?: boolean; hideCaption?: boolean; bare?: boolean };

/** When a case study is locked, every screenshot is encrypted at rest. This context carries
    the decryption key down to each image so the lock is enforced where the image is drawn. */
const LockCtx = createContext<{ locked: boolean; gated: boolean; cryptoKey: CryptoKey | null }>({
  locked: false,
  gated: false,
  cryptoKey: null,
});

/** Resolves an image's src against the lock: the tiny blurred thumbnail while gated, the
    decrypted full image once unlocked, and the plain src for any non-locked case study. */
function useShot(baseSrc: string): string {
  const { locked, gated, cryptoKey } = useContext(LockCtx);
  const [url, setUrl] = useState(locked ? thumbOf(baseSrc) : baseSrc);
  useEffect(() => {
    if (!locked) {
      setUrl(baseSrc);
      return;
    }
    if (gated || !cryptoKey) {
      setUrl(thumbOf(baseSrc));
      return;
    }
    let alive = true;
    decryptToUrl(cryptoKey, encOf(baseSrc))
      .then((u) => alive && setUrl(u))
      .catch(() => alive && setUrl(thumbOf(baseSrc)));
    return () => {
      alive = false;
    };
  }, [locked, gated, cryptoKey, baseSrc]);
  return url;
}

/** A framed, click-to-enlarge screenshot that honours the lock (thumbnail → decrypted). */
function Shot({ f, onZoom, className = "" }: { f: FigItem; onZoom: (z: NonNullable<Zoom>) => void; className?: string }) {
  const url = useShot(f.src);
  const zoom = () => onZoom({ src: url, caption: f.hideCaption ? "" : f.caption, scroll: false, ar: f.ar });
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={f.caption}
      loading="lazy"
      className={`${f.opaque ? "framed" : ""} ${f.bare ? "bare" : ""} ${className}`.trim()}
      role="button"
      tabIndex={0}
      aria-label={`${f.caption || "Image"}, click to enlarge`}
      onClick={zoom}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          zoom();
        }
      }}
    />
  );
}

function Lightbox({ z, onClose }: { z: NonNullable<Zoom>; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const laptop = z.ar >= 1.2;
  return (
    <motion.div
      className="lightbox"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={z.caption || "Enlarged view"}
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
        {z.scroll ? (
          <div className="lightbox-mock" style={{ aspectRatio: String(z.ar), ...(laptop ? { width: "min(92vw, 1100px)" } : { height: "min(84vh, 860px)" }) }}>
            {hasMock(z.src) ? <ScrollMock src={z.src} label={z.caption} /> : <StorePhone src={z.src} label={z.caption} />}
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={z.src} alt={z.caption} />
        )}
        {z.caption && <figcaption>{z.caption}</figcaption>}
      </motion.figure>
      <button type="button" className="lightbox-close" onClick={onClose} aria-label="Close">
        x
      </button>
    </motion.div>
  );
}

function BeforeAfter({ items, onZoom }: { items: { src: string; caption: string; ar: number }[]; onZoom: (z: NonNullable<Zoom>) => void }) {
  const [on, setOn] = useState(1);
  return (
    <div className="cs2-ba">
      <div className="cs2-ba-stack">
        {items.map((f, i) => (
          <figure key={f.src} className={`cs2-ba-face ${on === i ? "" : "off"}`} inert={on !== i} style={{ "--ar": f.ar } as React.CSSProperties}>
            <StorePhone src={f.src} label={f.caption} onEnlarge={() => onZoom({ src: f.src, caption: f.caption, scroll: true, ar: f.ar })} />
          </figure>
        ))}
      </div>
      <div className="cs2-ba-switch" role="group" aria-label="Compare designs">
        {["Before", "After"].map((name, i) => (
          <Fragment key={name}>
            {i > 0 && <span aria-hidden="true">/</span>}
            <button type="button" className={on === i ? "on" : ""} aria-pressed={on === i} onClick={() => setOn(i)}>
              {name}
            </button>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

/** N framed screenshots, one shown at a time, with a labelled tab per image (the caption is
    the label). The reader clicks through the views; a click on the image enlarges it. */
function TabFigures({ items, onZoom }: { items: FigItem[]; onZoom: (z: NonNullable<Zoom>) => void }) {
  const [on, setOn] = useState(0);
  return (
    <div className="cs2-tabs">
      <div className="cs2-tabs-switch" role="tablist" aria-label="Views">
        {items.map((f, i) => (
          <Fragment key={f.src}>
            {i > 0 && <span aria-hidden="true">/</span>}
            <button type="button" role="tab" aria-selected={on === i} className={on === i ? "on" : ""} onClick={() => setOn(i)}>
              {f.caption}
            </button>
          </Fragment>
        ))}
      </div>
      <div className="cs2-tabs-stack">
        {items.map((f, i) => (
          <figure key={f.src} className={`cs2-fig ${on === i ? "" : "off"}`} inert={on !== i} style={{ "--ar": f.ar } as React.CSSProperties}>
            {/* the tab label is the button above, not a lightbox caption */}
            <Shot f={{ ...f, hideCaption: true }} onZoom={onZoom} className="framed" />
          </figure>
        ))}
      </div>
    </div>
  );
}

/** a "Key: Value" list is metadata for the glance card, not body copy */
const isMeta = (b: Block) => b.kind === "list" && b.items.length > 0 && b.items.every((it) => /^[^:]{1,20}:\s+/.test(it.trim()));
const metaPairs = (b: Extract<Block, { kind: "list" }>) =>
  b.items.map((it) => {
    const i = it.indexOf(":");
    return { label: it.slice(0, i).trim(), value: it.slice(i + 1).trim() };
  });

const GENERIC_OPENERS = ["overview", "project summary", "summary", "coming soon"];

export default function CaseStudyScroll({
  doc,
  variant = "work",
  others,
  indexHref = "/",
}: {
  doc: FileDoc;
  variant?: "work" | "page";
  others?: { title: string; href: string }[];
  indexHref?: string;
}) {
  const [zoom, setZoom] = useState<Zoom>(null);
  // a locked case study ships only encrypted images; holding the derived key means unlocked.
  // the key lives in sessionStorage so a reload stays unlocked, and never the password itself.
  const keyStoreKey = `cs2-key-${doc.slug}`;
  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null);
  // the first encrypted image — used to verify an entered password by actually decrypting it
  const sampleEnc = useMemo(() => {
    for (const b of doc.pages.flat()) if (b.kind === "figures" && b.items[0]) return encOf(b.items[0].src);
    return null;
  }, [doc.pages]);
  useEffect(() => {
    try {
      const b64 = sessionStorage.getItem(keyStoreKey);
      if (b64) importKey(b64).then(setCryptoKey).catch(() => {});
    } catch {}
  }, [keyStoreKey]);
  const gated = !!doc.locked && !cryptoKey;
  const lockInput = useRef<HTMLInputElement>(null);
  // while gated, a figure click prompts for the password instead of enlarging
  const onZoom = useCallback(
    (z: NonNullable<Zoom>) => {
      if (gated) {
        lockInput.current?.focus();
        return;
      }
      setZoom(z);
    },
    [gated]
  );
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const isPage = variant === "page";

  const [lockError, setLockError] = useState(false);
  // the real gate: derive a key from the password and prove it decrypts the sample image
  const unlock = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const entered = lockInput.current?.value ?? "";
      try {
        const key = await deriveKey(entered);
        if (sampleEnc && (await keyWorks(key, sampleEnc))) {
          setCryptoKey(key);
          setLockError(false);
          try {
            sessionStorage.setItem(keyStoreKey, await exportKey(key));
          } catch {}
          return;
        }
      } catch {}
      setLockError(true);
    },
    [sampleEnc, keyStoreKey]
  );

  // the "+ More pages" menu closes on Escape or a click outside it
  useEffect(() => {
    if (!moreOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMoreOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  const { deck, meta, body, intro } = useMemo(() => {
    const all = doc.pages.flat();
    // "page" reads (about, references) render their content straight through: no deck
    // or at-a-glance pulled out, and no synthesised intro heading
    if (isPage)
      return {
        deck: null as string | null,
        meta: [] as { label: string; value: string }[],
        body: all,
        intro: null as string | null,
      };
    let deck: string | null = null;
    let intro: string | null = null;
    let meta: { label: string; value: string }[] = [];
    const body: Block[] = [];
    let droppedOpener = false;
    all.forEach((b, i) => {
      if (!deck && b.kind === "p") {
        deck = b.text;
        return;
      }
      if (meta.length === 0 && isMeta(b)) {
        meta = metaPairs(b as Extract<Block, { kind: "list" }>);
        return;
      }
      // the opening heading ("Overview", "Project Summary"…) now labels the intro
      // section (deck + at-a-glance + lead-in), sitting above everything else
      if (!droppedOpener && i <= 1 && b.kind === "h" && GENERIC_OPENERS.includes(b.text.trim().toLowerCase())) {
        droppedOpener = true;
        intro = b.text;
        return;
      }
      body.push(b);
    });
    return { deck, meta, body, intro: (intro as string | null) ?? "Overview" };
  }, [doc, isPage]);

  // group the body into sections — split at each heading, or at each cite (a quote's
  // name) for reference-style reads — so dividers, the TOC and the reading-focus dim
  // all work per section
  const introId = intro ? slugify(intro) : "";
  const groups = useMemo(() => {
    const gs: { id: string; label: string; idxs: number[] }[] = [];
    let cur = { id: introId, label: intro ?? "", idxs: [] as number[] };
    body.forEach((b, i) => {
      if (b.kind === "h" || b.kind === "part") {
        if (cur.idxs.length) gs.push(cur);
        cur = { id: slugify(b.text), label: plain(b.text), idxs: [i] };
      } else if (b.kind === "cite") {
        cur.idxs.push(i);
        if (!cur.id) cur.id = slugify(b.name);
        if (!cur.label) cur.label = b.name;
        gs.push(cur);
        cur = { id: "", label: "", idxs: [] };
      } else {
        cur.idxs.push(i);
      }
    });
    if (cur.idxs.length) gs.push(cur);
    // work reads always open with the intro section (deck + at-a-glance), even when no
    // body blocks sit above the first heading
    if (!isPage && intro && (gs.length === 0 || gs[0].id !== introId))
      gs.unshift({ id: introId, label: intro, idxs: [] });
    // a "page" read with part banners (About & Resume) names its lead content after the
    // doc title, so the rail can offer it as a landmark alongside each part
    if (isPage && gs.length && !gs[0].id && body.some((b) => b.kind === "part"))
      gs[0] = { ...gs[0], id: slugify(doc.title), label: doc.title };
    return gs;
  }, [body, intro, introId, isPage, doc.title]);

  // a page split by part banners (About / Resume) lists only those landmarks in the
  // rail — the lead section plus each part — not every sub-heading beneath them
  const hasParts = useMemo(() => body.some((b) => b.kind === "part"), [body]);
  // reference-style pages lead each section with the person's name as a title banner,
  // and drop the single page-title banner at the top
  const hasCites = useMemo(() => body.some((b) => b.kind === "cite"), [body]);
  const sections = useMemo(() => {
    const landmarks = groups.filter((g) => g.id && g.label);
    if (isPage && hasParts)
      return landmarks
        .filter((g) => g.id === slugify(doc.title) || body[g.idxs[0]]?.kind === "part")
        .map((g) => ({ id: g.id, text: g.label }));
    return landmarks.map((g) => ({ id: g.id, text: g.label }));
  }, [groups, isPage, hasParts, body, doc.title]);

  // scroll-spy: light the last section whose top has passed the activation line — and,
  // at the very bottom of the page, the final section (which can't reach that line)
  const [activeId, setActiveId] = useState("");
  useEffect(() => {
    if (!sections.length) return;
    const update = () => {
      const line = window.innerHeight * 0.28;
      let current = sections[0].id;
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) current = s.id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2)
        current = sections[sections.length - 1].id;
      setActiveId(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sections]);
  const currentId = activeId || sections[0]?.id;

  // Redraw each flow diagram to its column's width so it stays balanced: at the site's font
  // size where it fits, scaled down only on narrow screens so the whole chart fits the column.
  useEffect(() => {
    const pres = Array.from(
      document.querySelectorAll<HTMLPreElement>(".cs2-flow[data-flow]")
    );
    if (!pres.length) return;
    const fit = () => {
      for (const pre of pres) {
        const wrap = pre.parentElement;
        if (!wrap) continue;
        let data: { entry: string[]; steps: string[]; branches: string[] };
        try {
          data = JSON.parse(pre.dataset.flow ?? "");
        } catch {
          continue;
        }
        const colW = wrap.clientWidth;
        if (!colW) continue; // not laid out yet (e.g. mid-resize); leave it be
        pre.style.fontSize = ""; // measure at the base font size
        const cs = getComputedStyle(pre);
        const basePx = parseFloat(cs.fontSize) || 17;
        const meas = document.createElement("span");
        meas.style.cssText = "position:absolute;visibility:hidden;white-space:pre;";
        meas.style.fontFamily = cs.fontFamily; // the shorthand `font` is unreliable here
        meas.style.fontSize = cs.fontSize;
        meas.style.letterSpacing = cs.letterSpacing;
        meas.textContent = "0".repeat(50);
        document.body.appendChild(meas);
        const charW = meas.getBoundingClientRect().width / 50;
        meas.remove();
        if (!charW) continue; // font not measurable yet; keep current drawing
        const targetCols = Math.max(1, Math.round(colW / charW));
        const minCols = flowMinCols(data.entry, data.steps, data.branches);
        const W = Math.max(targetCols, minCols);
        pre.textContent = buildFlow(data.entry, data.steps, data.branches, W);
        // size the font so exactly W columns span the column width: the diagram fills it
        // with no right-edge gap. On desktop W≈colW/charW so this is a sub-pixel nudge off
        // the base size.
        const size = (basePx * colW) / (W * charW);
        pre.style.fontSize = size > 1 ? `${size}px` : "";
        // glyph advances round to whole pixels, so the line can still end a hair wide;
        // trim the size to the measured fit so the last label is never clipped
        if (pre.scrollWidth > wrap.clientWidth) {
          const fs = (parseFloat(getComputedStyle(pre).fontSize) * (wrap.clientWidth - 1)) / pre.scrollWidth;
          if (fs > 1) pre.style.fontSize = `${fs}px`;
        }
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    pres.forEach((p) => p.parentElement && ro.observe(p.parentElement));
    return () => ro.disconnect();
  }, [body]);

  const renderBlock = (b: Block, key: number) => {
    switch (b.kind) {
      case "p":
        return (
          <p key={key} className="cs2-p">
            {rich(upLabel(b.text))}
          </p>
        );
      case "h":
        return (
          <h2 key={key} className="cs2-h">
            {rich(b.text)}
          </h2>
        );
      case "part":
        return (
          <header key={key} className="cs2-banner cs2-part">
            <div className="cs2-rule" aria-hidden="true" />
            <h2 className="cs2-banner-title">{rich(b.text)}</h2>
            <div className="cs2-rule" aria-hidden="true" />
          </header>
        );
      case "sub":
        return (
          <h3 key={key} className="cs2-sub">
            {rich(b.text)}
          </h3>
        );
      case "list": {
        // a "{{meta}}" list renders as a dot-leader facts block, like the at-a-glance
        if (b.dots)
          return (
            <dl key={key} className="cs2-glance">
              {metaPairs(b).map((m) => (
                <div key={m.label} className="cs2-glance-row">
                  <dt>
                    <span className="cs2-glance-k">{m.label.toUpperCase()}</span>
                  </dt>
                  <dd className={m.value.length > 24 ? "wrap" : undefined}>{m.value}</dd>
                </div>
              ))}
            </dl>
          );
        const links = b.items.every((it) => /^\[[^\]]+\]\([^)]+\)$/.test(it));
        // "(1) Heading" items, each with an indented detail line → findings (distinguished
        // from a flat "(1)…" list by having sub-items)
        const hasSub = b.items.some((it) => it.startsWith("  "));
        const tops = b.items.filter((it) => !it.startsWith("  "));
        const ordered = hasSub && tops.length > 0 && tops.every((it) => /^(?:\d+\.|\(\d+\))\s/.test(it.trim()));
        // a flat list authored as "(1) …", "(2) …" shows its typed numbers instead of * bullets
        const numbered = !ordered && b.items.length > 0 && b.items.every((it) => /^\(\d+\)\s/.test(it.trim()));
        return (
          <ul key={key} className={`cs2-list ${links ? "links" : ""} ${numbered ? "numbered" : ""} ${ordered ? "ordered" : ""}`}>
            {b.items.map((it) => (
              <li key={it} className={it.startsWith("  ") ? "sub" : undefined}>
                {rich(ordered ? it.trim() : upLabel(it.trim()))}
              </li>
            ))}
          </ul>
        );
      }
      case "image":
        return (
          <figure key={key} className="cs2-fig">
            {b.tone.startsWith("/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.tone} alt={b.caption} loading="lazy" />
            ) : (
              <div className="cs2-img-block" style={{ background: `var(--file-${b.tone})` }} role="img" aria-label={b.caption} />
            )}
            {b.caption && <figcaption>{b.caption}</figcaption>}
          </figure>
        );
      case "figures": {
        if (b.toggle) return <BeforeAfter key={key} items={b.items} onZoom={onZoom} />;
        if (b.tabs) return <TabFigures key={key} items={b.items} onZoom={onZoom} />;
        // framed phone mocks: a caps label at the left margin, a typed "------>" leader
        // running across to the mock on the right; very tall screens sit in a scroll window
        if (b.frames)
          return (
            <div key={key} className="cs2-figs cs2-frames">
              {b.items.map((f) => {
                const tall = f.ar < 0.35;
                const zoom = () => onZoom({ src: f.src, caption: f.hideCaption ? "" : f.caption, scroll: false, ar: f.ar });
                return (
                  <figure key={f.src} className={`cs2-fig ${tall ? "tall" : ""}`} style={{ "--ar": f.ar } as React.CSSProperties}>
                    {f.caption && <figcaption>{f.caption}</figcaption>}
                    <span className="cs2-lead" aria-hidden="true" />
                    <div className="cs2-frame-screen">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={f.src}
                        alt={f.caption}
                        loading="lazy"
                        role="button"
                        tabIndex={0}
                        aria-label={`${f.caption || "Image"}, click to enlarge`}
                        onClick={zoom}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            zoom();
                          }
                        }}
                      />
                    </div>
                  </figure>
                );
              })}
            </div>
          );
        return (
          <div key={key} className={`cs2-figs ${b.items.length > 1 && !b.frames ? "multi" : ""} ${b.frames ? "cs2-frames" : ""}`}>
            {b.items.map((f) => (
              <figure key={f.src} className={`cs2-fig ${f.window ? "cs2-win" : f.scroll ? (f.ar < 1 ? "cs2-phone" : "cs2-wide") : ""}`} style={{ "--ar": f.ar } as React.CSSProperties}>
                {f.window ? (
                  // a fixed desktop-height window: the screen scrolls inside with its top bar pinned
                  <div className="cs2-scrollwin">
                    <div className="cs2-scrollwin-bar" aria-hidden="true">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.src.replace(/\.png$/, "-top.png")} alt="" draggable={false} />
                    </div>
                    <div className="cs2-scrollwin-view" tabIndex={0} role="region" aria-label={f.caption} onKeyDown={keepScrollKeys}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.src} alt={f.caption} draggable={false} />
                    </div>
                  </div>
                ) : f.scroll ? (
                  hasMock(f.src) ? (
                    <ScrollMock src={f.src} label={f.caption} onEnlarge={() => onZoom({ src: f.src, caption: f.hideCaption ? "" : f.caption, scroll: true, ar: f.ar })} />
                  ) : (
                    <StorePhone src={f.src} label={f.caption} onEnlarge={() => onZoom({ src: f.src, caption: f.hideCaption ? "" : f.caption, scroll: true, ar: f.ar })} />
                  )
                ) : (
                  <Shot f={f} onZoom={onZoom} />
                )}
                {!f.hideCaption && f.caption && <figcaption>{f.caption}</figcaption>}
              </figure>
            ))}
          </div>
        );
      }
      case "callouts": {
        // tall full screens sit in a device-outline window that scrolls, with the screen's own
        // status bar + top nav (a "-top" header image) pinned. `mock` gives that same device
        // outline to a shorter screen, shown whole with no pinned bar. short self-contained
        // cards (detail grids) render as a single bare image.
        // `bare` is for graphics that already carry their own border (detail cards): show the
        // image as-is, with no added frame stroke, so the corners don't read as a double line
        const bare = Boolean(b.bare);
        const tall = b.ar < 0.5 && !bare;
        const mock = Boolean(b.mock) && !tall && !bare;
        const variant = bare ? "bare" : tall ? "tall" : mock ? "device" : "card";
        const headerSrc = b.src.replace(/\.(?:png|jpe?g|webp)$/, "-top.png");
        const zoom = () => onZoom({ src: b.src, caption: b.caption, scroll: false, ar: b.ar });
        const img = (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="cs2-annot-img"
            src={b.src}
            alt={b.caption}
            loading="lazy"
            role="button"
            tabIndex={0}
            aria-label={`${b.caption || "Image"}, click to enlarge`}
            onClick={zoom}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                zoom();
              }
            }}
          />
        );
        return (
          <figure key={key} className={`cs2-annot ${variant}`}>
            <div className="cs2-annot-stage">
              <div className="cs2-annot-text">
                {b.caption && <h3 className="cs2-annot-head cs2-sub">{b.caption}</h3>}
                <ul className="cs2-annot-list">
                  {b.notes.map((n, i) => (
                    <li key={i}>{n.text}</li>
                  ))}
                </ul>
              </div>
              <div className="cs2-annot-media">
                {tall ? (
                  // a plain device outline: an outer body frame with a thin bezel, the screen
                  // (pinned header + scrolling shot) outlined inside it
                  <div className="cs2-annot-screen">
                    <div className="cs2-annot-pin">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="cs2-annot-pin-img" src={headerSrc} alt="" aria-hidden="true" />
                    </div>
                    <div className="cs2-annot-scroll">{img}</div>
                  </div>
                ) : mock ? (
                  // the same device outline around a shorter screen, shown whole; the screen takes
                  // the image's own ratio so its height is definite
                  <div className="cs2-annot-screen" style={{ "--ar": b.ar } as React.CSSProperties}>
                    {img}
                  </div>
                ) : (
                  img
                )}
              </div>
            </div>
          </figure>
        );
      }
      case "flow": {
        // a flow diagram drawn to the column width; the client effect redraws it to fit
        const cols = Math.max(57, flowMinCols(b.entry, b.steps, b.branches));
        return (
          <div key={key} className="cs2-flow-block">
            {b.title && <h3 className="cs2-sub">{b.title}</h3>}
            <div className="cs2-flow-wrap">
              <pre
                className="cs2-flow"
                data-flow={JSON.stringify({ entry: b.entry, steps: b.steps, branches: b.branches })}
              >
                {buildFlow(b.entry, b.steps, b.branches, cols)}
              </pre>
            </div>
          </div>
        );
      }
      case "cite":
        // the name and role lead the section as one heading; nothing renders inline here
        return null;
      case "contacts":
        return (
          <div key={key} className="cs2-contacts">
            {doc.email && (
              <div>
                EMAIL: <a href={`mailto:${doc.email}`}>{doc.email}</a>
              </div>
            )}
            {doc.linkedin && (
              <div>
                LINKEDIN:{" "}
                <a href={`https://www.${doc.linkedin}`} target="_blank" rel="noopener noreferrer">
                  {doc.linkedin}
                </a>
              </div>
            )}
          </div>
        );
      case "copy-email":
        return doc.email ? (
          <div key={key} className="cs2-contacts">
            <div>
              EMAIL: <a href={`mailto:${doc.email}`}>{doc.email}</a>
            </div>
          </div>
        ) : null;
      default:
        return null;
    }
  };

  return (
    <LockCtx.Provider value={{ locked: !!doc.locked, gated, cryptoKey }}>
    <main className={`cs2 ${isPage ? "cs2-page" : ""} ${isDark(doc.color) ? "on-dark" : ""} ${gated ? "locked" : ""}`}>
      {/* mobile-only breadcrumb: "Index / [title]" pinned to the top on scroll
          (the left rail is hidden at this width) */}
      <nav className="cs2-crumbs" aria-label="Breadcrumb">
        <Link href={indexHref} className="cs2-crumbs-back">
          <span aria-hidden="true">&lt;</span> Index
        </Link>
        <span className="cs2-crumbs-sep" aria-hidden="true">/</span>
        <span className="cs2-crumbs-here" aria-current="page">{doc.title}</span>
      </nav>
      <aside className="cs2-rail">
        <Link href={indexHref} className="cs2-back">
          <span aria-hidden="true">&lt;</span>
          <span className="cs2-back-word">Index</span>
        </Link>
        {sections.length > 0 && (
          <nav className="cs2-toc" aria-label={doc.title}>
            <span className="cs2-toc-head">{hasParts ? doc.label : doc.title}</span>
            {sections.map((s) => (
              <a key={s.id} href={`#${s.id}`} className={currentId === s.id ? "on" : ""} aria-current={currentId === s.id ? "true" : undefined}>
                {s.text}
              </a>
            ))}
          </nav>
        )}
        {others && others.length > 0 && (
          <div className="cs2-more" ref={moreRef}>
            <button type="button" className="cs2-more-btn" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)}>
              {moreOpen ? "- Less pages" : "+ More pages"}
            </button>
            {moreOpen && (
              <ul className="cs2-more-list">
                {others.map((o) => (
                  <li key={o.href}>
                    <Link href={o.href} onClick={() => setMoreOpen(false)}>
                      {o.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </aside>

      <div className="cs2-col">
        {doc.locked && gated && (
          <form className="cs2-lock" onSubmit={unlock}>
            <div className="cs2-lock-rule" aria-hidden="true" />
            <div className="cs2-lock-body">
              <p className="cs2-lock-title">[ LOCKED ]</p>
              <p className="cs2-lock-note">
                The images in this case study are blurred. Enter the password to view them.
              </p>
              <div className="cs2-lock-row">
                <input
                  ref={lockInput}
                  type="password"
                  className={`cs2-lock-input ${lockError ? "err" : ""}`}
                  placeholder="Password"
                  aria-label="Password"
                  autoComplete="off"
                  onChange={() => lockError && setLockError(false)}
                />
                <button type="submit" className="cs2-lock-btn">
                  [ Unlock ]
                </button>
              </div>
              {lockError && (
                <p className="cs2-lock-err" role="alert">
                  That password did not match. Try again.
                </p>
              )}
            </div>
            <div className="cs2-lock-rule" aria-hidden="true" />
          </form>
        )}
        {isPage && !hasCites && (
          <header className="cs2-banner">
            <div className="cs2-rule" aria-hidden="true" />
            <h1 className="cs2-banner-title">{doc.title}</h1>
            <div className="cs2-rule" aria-hidden="true" />
          </header>
        )}
        {groups.map((g, gi) => {
          // reference-style sections (a quote + cite) lead with the person's name as a subheading
          const citeBlock = g.idxs.map((i) => body[i]).find((b): b is Extract<Block, { kind: "cite" }> => b.kind === "cite");
          return (
          <section key={g.id || `g${gi}`} id={g.id || undefined} className="cs2-sec">
            {citeBlock && (
              <header className="cs2-banner cs2-refbanner">
                <div className="cs2-rule" aria-hidden="true" />
                <h2 className="cs2-banner-title">
                  {citeBlock.name}: {citeBlock.role}
                </h2>
                <div className="cs2-rule" aria-hidden="true" />
              </header>
            )}
            {!isPage && g.id === introId && (
              <>
                {intro && <h2 className="cs2-h">{intro}</h2>}
                {meta.length > 0 && (
                  <dl className="cs2-glance" aria-label="At a glance">
                    {meta.map((m) => (
                      <div key={m.label} className="cs2-glance-row">
                        <dt>
                          <span className="cs2-glance-k">{m.label.toUpperCase()}</span>
                        </dt>
                        <dd className={m.value.length > 24 ? "wrap" : undefined}>{m.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {deck && <p className="cs2-deck">{rich(deck)}</p>}
              </>
            )}
            {g.idxs.map((i) => renderBlock(body[i], i))}
          </section>
          );
        })}
      </div>

      <AnimatePresence>{zoom && <Lightbox z={zoom} onClose={() => setZoom(null)} />}</AnimatePresence>
    </main>
    </LockCtx.Provider>
  );
}
