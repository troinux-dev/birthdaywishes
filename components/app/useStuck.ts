"use client";

import { useEffect, useRef, useState } from "react";

/** True once the element has reached the top of the app's scrolling sheet (it's pinned there) — for a shadow under it. */
export function useStuck<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = ref.current, sheet = el?.closest(".app-sheet") as HTMLElement | null;
    if (!el || !sheet) return;
    const on = () => setStuck(sheet.scrollTop > 0 && el.getBoundingClientRect().top - sheet.getBoundingClientRect().top < 1);
    sheet.addEventListener("scroll", on, { passive: true }); on();
    return () => sheet.removeEventListener("scroll", on);
  }, []);
  return [ref, stuck] as const;
}
