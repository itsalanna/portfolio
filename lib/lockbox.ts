/**
 * Client-side decryption for the locked case-study images.
 *
 * The build ships only ciphertext (`<name>.enc`, AES-256-GCM) plus a tiny unreadable
 * `<name>.thumb.jpg` preview. The full image never exists in cleartext on the server; it is
 * decrypted in the browser from the reader's password. SALT and ITERATIONS must match
 * scripts/lock-images.mjs exactly.
 */
const SALT = Uint8Array.from(atob("sPMHIp9SlFGaz0utC8yP+g=="), (c) => c.charCodeAt(0));
const ITERATIONS = 150000;

export const thumbOf = (src: string) => src.replace(/\.jpg$/i, ".thumb.jpg");
export const encOf = (src: string) => src.replace(/\.jpg$/i, ".enc");

export async function deriveKey(password: string): Promise<CryptoKey> {
  const km = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: SALT, iterations: ITERATIONS, hash: "SHA-256" },
    km,
    { name: "AES-GCM", length: 256 },
    true,
    ["decrypt"]
  );
}

export async function exportKey(key: CryptoKey): Promise<string> {
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", key));
  return btoa(String.fromCharCode(...raw));
}

export async function importKey(b64: string): Promise<CryptoKey> {
  const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", true, ["decrypt"]);
}

async function decryptBytes(key: CryptoKey, buf: ArrayBuffer): Promise<ArrayBuffer> {
  const bytes = new Uint8Array(buf);
  const iv = bytes.slice(0, 12);
  const data = bytes.slice(12); // ciphertext ‖ 16-byte GCM tag, as Web Crypto expects
  return crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
}

// one decrypt per .enc per session, shared across every component that shows it
const cache = new Map<string, Promise<string>>();

export function decryptToUrl(key: CryptoKey, encUrl: string): Promise<string> {
  const hit = cache.get(encUrl);
  if (hit) return hit;
  const p = (async () => {
    const res = await fetch(encUrl);
    const plain = await decryptBytes(key, await res.arrayBuffer());
    return URL.createObjectURL(new Blob([plain], { type: "image/jpeg" }));
  })();
  cache.set(encUrl, p);
  p.catch(() => cache.delete(encUrl)); // a wrong key must not poison a later valid one
  return p;
}

/** True only if the key actually decrypts the sample — this is the real password check. */
export async function keyWorks(key: CryptoKey, encUrl: string): Promise<boolean> {
  try {
    const res = await fetch(encUrl);
    await decryptBytes(key, await res.arrayBuffer());
    return true;
  } catch {
    return false;
  }
}
