"use client";

import { useEffect, useState } from "react";
import Flower from "./Flower";

/** Light / dark: swaps foreground and background everywhere. Remembered between visits. */
export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const set = (d: boolean) => {
    setDark(d);
    document.documentElement.classList.toggle("dark", d);
    try {
      localStorage.setItem("theme", d ? "dark" : "light");
    } catch {}
  };
  return (
    <div className="theme-toggle">
      <small className="copyright">© Alanna Garrigan <Flower /> 2026</small>
      <div className="modes" role="group" aria-label="Color mode">
        <button type="button" className={dark ? "" : "on"} aria-pressed={!dark} onClick={() => set(false)}>
          Light
        </button>
        <span aria-hidden="true">/</span>
        <button type="button" className={dark ? "on" : ""} aria-pressed={dark} onClick={() => set(true)}>
          Dark
        </button>
      </div>
    </div>
  );
}
