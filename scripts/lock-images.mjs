// One-time (re-runnable) encryption of the locked case-study images.
//
//   LOCK_PW='the password' node scripts/lock-images.mjs
//
// For every *.jpg under the locked project folders it writes, beside the original:
//   <name>.enc        AES-256-GCM ciphertext (iv ‖ ciphertext ‖ tag), key = PBKDF2(pw, SALT)
//   <name>.thumb.jpg  a tiny, deliberately unreadable preview for the blurred locked state
// then moves the full-resolution <name>.jpg out of /public (so only ciphertext deploys),
// into design/locked-src/ — gitignored, kept so the images can be re-encrypted later.
//
// The browser decrypts with the same password via Web Crypto. SALT and ITERATIONS below
// must stay in lock-step with components/CaseStudyScroll.tsx.
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const SALT = Buffer.from("sPMHIp9SlFGaz0utC8yP+g==", "base64");
const ITERATIONS = 150000;
const THUMB_MAX = 48; // px on the long edge — stretched + blurred, this leaks nothing legible

const ROOT = path.resolve(import.meta.dirname, "..");
const PROJECTS = ["voice-perio", "self-serve-templates"];
const SRC_KEEP = path.join(ROOT, "design", "locked-src");

const pw = process.env.LOCK_PW;
if (!pw) {
  console.error("Set LOCK_PW to the case-study password.");
  process.exit(1);
}
const key = crypto.pbkdf2Sync(pw, SALT, ITERATIONS, 32, "sha256");

function encrypt(buf) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(buf), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, ct, tag]); // iv(12) ‖ ciphertext ‖ tag(16)
}

let n = 0;
for (const proj of PROJECTS) {
  const dir = path.join(ROOT, "public", "projects", proj);
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith(".jpg") || file.endsWith(".thumb.jpg")) continue;
    const base = file.slice(0, -4);
    const src = path.join(dir, file);
    const thumb = path.join(dir, `${base}.thumb.jpg`);
    const enc = path.join(dir, `${base}.enc`);

    execFileSync("sips", ["-Z", String(THUMB_MAX), src, "--out", thumb], { stdio: "ignore" });
    fs.writeFileSync(enc, encrypt(fs.readFileSync(src)));

    const keepDir = path.join(SRC_KEEP, proj);
    fs.mkdirSync(keepDir, { recursive: true });
    fs.renameSync(src, path.join(keepDir, file));
    n++;
    console.log(`locked ${proj}/${file}`);
  }
}
console.log(`\nDone: ${n} image(s) encrypted. Plaintext moved to design/locked-src/.`);
