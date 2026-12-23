"use client";

import { useEffect } from "react";

/** A pop-up: a bottom sheet on phones, a centred card on wider screens (v0.17.0 boards 18–22). */
export default function Sheet({ title, sub, onClose, children, foot, wide = false }: {
  title: string; sub?: string; onClose: () => void; children: React.ReactNode; foot?: React.ReactNode; wide?: boolean;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    document.body.classList.add("sheet-open");
    return () => { window.removeEventListener("keydown", key); document.body.classList.remove("sheet-open"); };
  }, [onClose]);
  return (
    <div className="ps-wrap" onClick={onClose}>
      <div className={`ps ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <span className="ps-grab" aria-hidden />
        <div className="ps-head">
          <h2>{title}</h2>
          <button type="button" className="ps-cancel" onClick={onClose}>Cancel</button>
        </div>
        {sub && <p className="ps-sub">{sub}</p>}
        <div className="ps-body">{children}</div>
        {foot && <div className="ps-foot">{foot}</div>}
      </div>
    </div>
  );
}
