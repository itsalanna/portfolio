import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { Block, FileDoc, routeFor } from "./types";

const DIR = path.join(process.cwd(), "content");

/** whether an image fills its rectangle (a full-bleed screenshot) rather than having a
    transparent background: JPEGs, and PNGs saved without an alpha channel. */
function isOpaque(src: string): boolean {
  if (/\.jpe?g$/i.test(src)) return true;
  try {
    const png = fs.readFileSync(path.join(process.cwd(), "public", src));
    const colorType = png[25]; // PNG IHDR: 4 = grey + alpha, 6 = colour + alpha
    if (colorType === 4 || colorType === 6) return false;
    // palette and plain PNGs are transparent only with a tRNS chunk (before the image data)
    const idat = png.indexOf("IDAT");
    const trns = png.indexOf("tRNS");
    return !(trns > 0 && (idat < 0 || trns < idat));
  } catch {
    return false;
  }
}
/** `<!-- page -->` starts a page; `<!-- page: Alanna on… TOPIC -->` also labels it. */
const PAGE_BREAK = /^\s*<!--\s*page(?::\s*(.*?))?\s*-->\s*$/m;

function parseBlocks(src: string): Block[] {
  return src
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b): Block => {
      if (b === "{{copy-email}}") return { kind: "copy-email" };
      if (b === "{{contacts}}") return { kind: "contacts" };
      const cite = b.match(/^\{\{cite:\s*(.+?)\s*\|\s*(.+?)\s*\}\}$/);
      if (cite) return { kind: "cite", name: cite[1], role: cite[2] };
      // "{{flow}}": a title line, then the diagram described as data — "entry:" sources
      // (pipe-separated), one "step:" per box, and "branch:" outcomes (pipe-separated).
      // the title renders as a subheading; the diagram is drawn to fit its column width.
      if (b.startsWith("{{flow}}")) {
        const rest = b.replace(/^\{\{flow\}\}\n?/, "").split("\n");
        const title = (rest.shift() || "").trim();
        const entry: string[] = [];
        const steps: string[] = [];
        const branches: string[] = [];
        const split = (s: string) =>
          s.split("|").map((p) => p.trim()).filter(Boolean);
        for (const line of rest) {
          const m = line.trim().match(/^(entry|step|branch):\s*(.*)$/);
          if (!m) continue;
          if (m[1] === "entry") entry.push(...split(m[2]));
          else if (m[1] === "step") steps.push(m[2].trim());
          else branches.push(...split(m[2]));
        }
        return { kind: "flow", title, entry, steps, branches };
      }
      // a block of real images (src from /public, ending #WxH) becomes one row of figures
      // "{{fill}}" on the line before the images: they grow to fill the page, centred.
      // "{{fill before-after}}": two images, one at a time, with a Before / After switch.
      // "![_Caption](…)": the caption is not shown (it stays as the image's alt text).
      // "(/src#WxH scroll)": a framed screen the visitor scrolls (ScrollMock, StorePhone).
      let lines = b.split("\n");
      let wide = false;
      if (lines[0].trim() === "{{wide}}") { wide = true; lines = lines.slice(1); }
      // "{{callouts}}": one phone screen with feature callouts. The image comes first,
      // then "- NN: note" lines, where NN is the % down the image the note points at.
      if (lines[0].trim() === "{{callouts}}") {
        const im = (lines[1] || "").match(/^!\[(.*)\]\((\/[^)#]+)#(\d+)x(\d+)((?: \w+)*)\)/);
        if (im) {
          const notes = lines
            .slice(2)
            .map((l) => l.match(/^-\s*(\d+(?:\.\d+)?)\s*:\s*(.+)$/))
            .filter((m): m is RegExpMatchArray => Boolean(m))
            .map((m) => ({ at: +m[1], text: m[2].trim() }));
          const cap = im[1].startsWith("_") ? im[1].slice(1) : im[1];
          const flags = (im[5] || "").trim().split(/\s+/);
          const mock = flags.includes("mock");
          const bare = flags.includes("bare");
          return { kind: "callouts", src: im[2], caption: cap, ar: +im[3] / +im[4], mock, bare, notes };
        }
      }
      // "{{frames}}": a vertical stack of pre-framed phone mockups, right-aligned
      const frames = lines[0].trim() === "{{frames}}";
      if (frames) lines = lines.slice(1);
      // "{{tabs}}": N framed images shown one at a time; each image's caption is its tab label
      const tabs = lines[0].trim() === "{{tabs}}";
      if (tabs) lines = lines.slice(1);
      const toggle = lines[0].trim() === "{{fill before-after}}";
      const fill = toggle || lines[0].trim() === "{{fill}}";
      if (fill) lines = lines.slice(1);
      // trailing flags after #WxH: "scroll" (framed scroll mock) and "bare" (no border, rounded)
      const figs = lines.map((l) => l.match(/^!\[(.*)\]\((\/[^)#]+)#(\d+)x(\d+)((?: \w+)*)\)$/));
      if (lines.length && figs.every(Boolean))
        return {
          kind: "figures",
          fill,
          wide,
          frames,
          tabs: tabs && lines.length > 1,
          toggle: toggle && lines.length === 2,
          items: figs.map((m) => {
            const hideCaption = m![1].startsWith("_");
            const flags = (m![5] || "").trim().split(/\s+/).filter(Boolean);
            const scroll = flags.includes("scroll");
            const bare = flags.includes("bare");
            const windowed = flags.includes("window");
            const base = { caption: hideCaption ? m![1].slice(1) : m![1], hideCaption, src: m![2], ar: +m![3] / +m![4], bare, window: windowed };
            if (scroll) return { ...base, opaque: false, scroll };
            return { ...base, opaque: bare ? false : isOpaque(m![2]) };
          }),
        };
      const img = b.match(/^!\[(.*)\]\((.*)\)$/);
      if (img) return { kind: "image", caption: img[1], tone: img[2] };
      // "{{meta}}" before a "- Key: Value" list renders it as a dot-leader facts block
      if (lines[0].trim() === "{{meta}}" && lines.length > 1 && lines.slice(1).every((l) => /^- .+?:\s/.test(l)))
        return { kind: "list", dots: true, items: lines.slice(1).map((l) => l.slice(2)) };
      if (b.startsWith("### ")) return { kind: "sub", text: b.slice(4) };
      if (b.startsWith("## ")) return { kind: "h", text: b.slice(3) };
      if (b.startsWith("# ")) return { kind: "part", text: b.slice(2) };
      // "- item"; "  - item" is a sub-item, kept with its indent so the page can nest it
      if (b.split("\n").every((l) => /^(  )?- /.test(l)))
        return { kind: "list", items: b.split("\n").map((l) => (l.startsWith("- ") ? l.slice(2) : "  " + l.slice(4))) };
      // a line ending in "\\" breaks there; other line breaks are just wrapping
      return { kind: "p", text: b.split(/\\\n/).map((l) => l.trim().replace(/\s*\n\s*/g, " ")).join("\n") };
    });
}

function splitPages(content: string) {
  const parts = content.split(PAGE_BREAK);
  const raw: { label: string | null; src: string }[] = [{ label: null, src: parts[0] }];
  for (let i = 1; i < parts.length; i += 2) raw.push({ label: parts[i] ?? null, src: parts[i + 1] ?? "" });
  const pages = raw.filter((r) => r.src.trim());
  return { pages: pages.map((r) => parseBlocks(r.src)), pageLabels: pages.map((r) => r.label) };
}

/** Every .mdx file in /content is one card. Adding a file re-lays-out the box. */
export function loadFiles(): FileDoc[] {
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(DIR, f), "utf8"));
      const doc = {
        slug: data.slug ?? f.replace(/\.mdx$/, ""),
        title: data.title,
        label: data.label,
        compartment: data.compartment,
        color: data.color,
        featured: !!data.featured,
        code: data.code,
        dates: data.dates,
        annotate: data.annotate,
        email: data.email,
        linkedin: data.linkedin,
        order: data.order ?? 99,
        comingSoon: data.comingSoon ?? false,
        locked: data.locked ?? false,
        passwordHash: data.passwordHash,
        ...splitPages(content),
      } as Omit<FileDoc, "route" | "prefix">;
      return { ...doc, route: routeFor(doc) };
    })
    .sort((a, b) => a.order - b.order)
    .map((f, i, all) => {
      if (f.compartment !== "work") return f;
      if (f.comingSoon) return { ...f, prefix: "Coming Soon" };
      // projects are numbered from the front of the box (the highest order is at the front)
      const n = all.filter((g) => g.compartment === "work" && !g.comingSoon && g.order >= f.order).length;
      return { ...f, prefix: `Project ${n}` };
    });
}
