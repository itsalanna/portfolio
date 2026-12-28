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
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Block, FileDoc, isDark } from "@/lib/types";
import ScrollMock, { hasMock } from "./ScrollMock";
import StorePhone from "./StorePhone";

/** **bold** and [links](https://…) inside a line */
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

type Zoom = { src: string; caption: string; scroll: boolean; ar: number } | null;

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
        ✕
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

/** a "Key: Value" list is metadata for the glance card, not body copy */
const isMeta = (b: Block) => b.kind === "list" && b.items.length > 0 && b.items.every((it) => /^[^:]{1,20}:\s+/.test(it.trim()));
const metaPairs = (b: Extract<Block, { kind: "list" }>) =>
  b.items.map((it) => {
    const i = it.indexOf(":");
    return { label: it.slice(0, i).trim(), value: it.slice(i + 1).trim() };
  });

const GENERIC_OPENERS = ["overview", "project summary", "summary", "coming soon"];

export default function CaseStudyScroll({ doc }: { doc: FileDoc }) {
  const [zoom, setZoom] = useState<Zoom>(null);
  const onZoom = useCallback((z: NonNullable<Zoom>) => setZoom(z), []);

  const { deck, meta, body, eyebrow } = useMemo(() => {
    const all = doc.pages.flat();
    let deck: string | null = null;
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
      // drop a single generic opening heading ("Overview" etc.) — the hero replaces it
      if (!droppedOpener && i <= 1 && b.kind === "h" && GENERIC_OPENERS.includes(b.text.trim().toLowerCase())) {
        droppedOpener = true;
        return;
      }
      body.push(b);
    });
    const company = meta.find((m) => /company/i.test(m.label))?.value;
    const date = meta.find((m) => /date|time|year/i.test(m.label))?.value;
    const eyebrow = [company, date].filter(Boolean).join("  ·  ");
    return { deck, meta, body, eyebrow };
  }, [doc]);

  const renderBlock = (b: Block, key: number) => {
    switch (b.kind) {
      case "p":
        return (
          <p key={key} className="cs2-p">
            {rich(b.text)}
          </p>
        );
      case "h":
        return (
          <h2 key={key} className="cs2-h">
            {rich(b.text, true)}
          </h2>
        );
      case "list":
        return (
          <ul key={key} className={`cs2-list ${b.items.every((it) => /^\[[^\]]+\]\([^)]+\)$/.test(it)) ? "links" : ""}`}>
            {b.items.map((it) => (
              <li key={it} className={it.startsWith("  ") ? "sub" : undefined}>
                {rich(it.trim(), /^\[[^\]]+\]\([^)]+\)$/.test(it))}
              </li>
            ))}
          </ul>
        );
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
        return (
          <div key={key} className={`cs2-figs ${b.items.length > 1 ? "multi" : ""}`}>
            {b.items.map((f) => (
              <figure key={f.src} className="cs2-fig" style={{ "--ar": f.ar } as React.CSSProperties}>
                {f.scroll ? (
                  hasMock(f.src) ? (
                    <ScrollMock src={f.src} label={f.caption} onEnlarge={() => onZoom({ src: f.src, caption: f.hideCaption ? "" : f.caption, scroll: true, ar: f.ar })} />
                  ) : (
                    <StorePhone src={f.src} label={f.caption} onEnlarge={() => onZoom({ src: f.src, caption: f.hideCaption ? "" : f.caption, scroll: true, ar: f.ar })} />
                  )
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={f.src}
                    alt={f.caption}
                    loading="lazy"
                    className={f.opaque ? "framed" : ""}
                    role="button"
                    tabIndex={0}
                    aria-label={`${f.caption || "Image"} — click to enlarge`}
                    onClick={() => onZoom({ src: f.src, caption: f.hideCaption ? "" : f.caption, scroll: false, ar: f.ar })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onZoom({ src: f.src, caption: f.hideCaption ? "" : f.caption, scroll: false, ar: f.ar });
                      }
                    }}
                  />
                )}
                {!f.hideCaption && f.caption && <figcaption>{f.caption}</figcaption>}
              </figure>
            ))}
          </div>
        );
      }
      case "cite":
        return (
          <blockquote key={key} className="cs2-cite">
            <p className="cs2-cite-name">{b.name}</p>
            <p className="cs2-cite-role">{b.role}</p>
          </blockquote>
        );
      default:
        return null;
    }
  };

  return (
    <main className={`cs2 ${isDark(doc.color) ? "on-dark" : ""}`}>
      <nav className="cs2-nav">
        <Link href="/v2" className="cs2-back">
          <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">
            <path d="M6.5 1 2 5l4.5 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          All projects
        </Link>
        <span className="cs2-tag">{doc.comingSoon ? "Coming soon" : doc.prefix}</span>
      </nav>

      <header className="cs2-hero">
        {eyebrow && <p className="cs2-eyebrow">{eyebrow}</p>}
        <h1 className="cs2-title">{doc.title}</h1>
        {deck && <p className="cs2-deck">{rich(deck)}</p>}
      </header>

      {meta.length > 0 && (
        <aside className="cs2-glance" aria-label="At a glance">
          <p className="cs2-glance-label">At a glance</p>
          <dl>
            {meta.map((m) => (
              <div key={m.label} className="cs2-glance-row">
                <dt>{m.label}</dt>
                <dd>{m.value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      )}

      <article className="cs2-body">{body.map(renderBlock)}</article>

      <footer className="cs2-foot">
        <Link href="/v2" className="cs2-back">
          <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">
            <path d="M6.5 1 2 5l4.5 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          Back to all projects
        </Link>
      </footer>

      <AnimatePresence>{zoom && <Lightbox z={zoom} onClose={() => setZoom(null)} />}</AnimatePresence>
    </main>
  );
}
