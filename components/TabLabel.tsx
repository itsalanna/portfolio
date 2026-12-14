"use client";

import { useEffect, useState } from "react";
import { fitLabel, tabText } from "@/lib/fitLabel";
import { TAB_PAD } from "@/lib/iso";

/**
 * A folder's tab on the flying and open folder. Projects: "Project N" on the left and
 * the project's name on the right. Other folders: just the name, on the left.
 */
export function TabLabel({ prefix, text, width, base: boxSize, endRoom = 0 }: { prefix?: string; text: string; width: number; base?: number; endRoom?: number }) {
  // the same size the name has in the box (22px / 14px if that is unknown); a long name shrinks to fit
  const compute = () => {
    if (typeof window === "undefined") return undefined;
    // the name in the box already fits its tab, so its size is used as is
    if (boxSize) return boxSize;
    return fitLabel(tabText(text, prefix), window.innerWidth < 640 ? 14 : 22, width * (1 - 2 * TAB_PAD));
  };
  // worked out straight away, so the very first frame is the right size
  const [size, setSize] = useState<number | undefined>(compute);
  useEffect(() => {
    setSize(compute());
    document.fonts?.ready.then(() => setSize(compute()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefix, text, width, boxSize]);
  const pad = width * TAB_PAD;
  return (
    <span className="tab-label" style={{ paddingInlineStart: pad, paddingInlineEnd: Math.max(pad, endRoom), fontSize: size }} aria-hidden="true">
      <span>{tabText(text, prefix)}</span>
    </span>
  );
}
