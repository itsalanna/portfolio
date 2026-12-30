export type Compartment = "work" | "about" | "other";
export type FileColor =
  | "white"
  | "pink"
  | "orange"
  | "yellow"
  | "sage"
  | "coral"
  | "slate"
  | "plum"
  | "forest";

export type Block =
  | { kind: "p"; text: string }
  | { kind: "h"; text: string }
  /** a "#" part title: a large, ruled banner mid-page (e.g. "Resume" on the About page) */
  | { kind: "part"; text: string }
  /** a "###" subheading, one level below a section heading */
  | { kind: "sub"; text: string }
  | { kind: "list"; items: string[]; /** render as a dot-leader facts block, like the glance */ dots?: boolean }
  | { kind: "image"; caption: string; tone: string }
  /** real images or scrollable mockups, side by side; `ar` is width ÷ height */
  | { kind: "figures"; fill?: boolean; /** image spans the full text width, not the half-page cap */ wide?: boolean; /** a right-aligned vertical stack of pre-framed phone mockups */ frames?: boolean; /** two images shown one at a time, with a Before / After switch */ toggle?: boolean; /** N framed images shown one at a time, with a labelled tab per image (captions are the tab labels) */ tabs?: boolean; items: { caption: string; src: string; ar: number; opaque: boolean; hideCaption?: boolean; scroll?: boolean; /** no border, rounded corners */ bare?: boolean; /** sits in a fixed desktop-height window the visitor scrolls */ window?: boolean }[] }
  /** one phone screen with callouts pointing at features; `at` is the % down the image each note targets.
   *  `mock` forces the device-outline frame for a screen that isn't tall enough to be one by default */
  | { kind: "callouts"; src: string; caption: string; ar: number; mock?: boolean; bare?: boolean; notes: { at: number; text: string }[] }
  /** a flow diagram, drawn to fit its column: entry sources, step boxes, branch outcomes */
  | { kind: "flow"; title: string; entry: string[]; steps: string[]; branches: string[] }
  | { kind: "copy-email" }
  | { kind: "contacts" }
  | { kind: "cite"; name: string; role: string };

export type FileDoc = {
  slug: string;
  title: string;
  label: string;
  compartment: Compartment;
  color: FileColor;
  featured: boolean;
  code?: string;
  dates?: string;
  annotate?: string;
  email?: string;
  /** LinkedIn profile path, e.g. "linkedin.com/in/name" */
  linkedin?: string;
  order: number;
  /** a placeholder project: shows "Coming Soon" on the tab, no number */
  comingSoon?: boolean;
  /** images in this case study are blurred until a password is entered (a client-side,
   *  visual-only gate: it deters casual viewing, it is not cryptographic protection) */
  locked?: boolean;
  /** SHA-256 hex of the password that reveals the images */
  passwordHash?: string;
  /** projects only: "Project 1"… on the left of the tab, counted from the front of the box */
  prefix?: string;
  route: string;
  pages: Block[][];
  /** optional label per page, from `<!-- page: … -->` */
  pageLabels: (string | null)[];
};

export const DARK_FILES: FileColor[] = ["slate", "plum", "forest"];
export const isDark = (c: FileColor) => DARK_FILES.includes(c);

export function routeFor(f: { compartment: Compartment; slug: string }) {
  if (f.compartment === "work") return `/work/${f.slug}`;
  if (f.compartment === "about") return "/about";
  return `/${f.slug}`; // cv, contact
}
