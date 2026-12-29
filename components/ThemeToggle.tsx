"use client";

import { useEffect, useState } from "react";
import Flower from "./Flower";

type Mode = "light" | "dark" | "pink";

const Sun = () => (
  <svg className="mode-ico" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="4.5" fill="currentColor" />
    <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="12" y1="1.5" x2="12" y2="4" />
      <line x1="12" y1="20" x2="12" y2="22.5" />
      <line x1="1.5" y1="12" x2="4" y2="12" />
      <line x1="20" y1="12" x2="22.5" y2="12" />
      <line x1="4.2" y1="4.2" x2="6" y2="6" />
      <line x1="18" y1="18" x2="19.8" y2="19.8" />
      <line x1="19.8" y1="4.2" x2="18" y2="6" />
      <line x1="6" y1="18" x2="4.2" y2="19.8" />
    </g>
  </svg>
);

const Moon = () => (
  <svg className="mode-ico" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="currentColor" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);

/** Light / dark / pink: swaps foreground and background everywhere. Remembered between visits. */
export default function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("light");
  useEffect(() => {
    const el = document.documentElement;
    setMode(el.classList.contains("dark") ? "dark" : el.classList.contains("pink") ? "pink" : "light");
  }, []);
  const set = (m: Mode) => {
    setMode(m);
    const el = document.documentElement;
    el.classList.toggle("dark", m === "dark");
    el.classList.toggle("pink", m === "pink");
    try {
      localStorage.setItem("theme", m);
    } catch {}
  };
  return (
    <div className="theme-toggle">
      <small className="copyright">© Alanna Garrigan 2026</small>
      <div className="modes" role="group" aria-label="Color mode">
        <button type="button" className={mode === "light" ? "on" : ""} aria-pressed={mode === "light"} onClick={() => set("light")}>
          <Sun /> Light
        </button>
        <span aria-hidden="true">/</span>
        <button type="button" className={mode === "dark" ? "on" : ""} aria-pressed={mode === "dark"} onClick={() => set("dark")}>
          <Moon /> Dark
        </button>
        <span aria-hidden="true">/</span>
        <button type="button" className={mode === "pink" ? "on" : ""} aria-pressed={mode === "pink"} onClick={() => set("pink")}>
          <Flower /> Pink
        </button>
      </div>
    </div>
  );
}
