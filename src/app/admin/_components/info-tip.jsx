"use client";

// Ikon "i" kecil; keterangan muncul saat diarahkan kursor / disentuh / difokus.
// Posisi dihitung terhadap layar (position: fixed) agar tidak terpotong kotak tabel yang bisa digulir;
// muncul di atas ikon bila ruang di bawah tidak cukup, dan tetap di dalam lebar layar.
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import s from "@/app/admin/admin.module.css";

export default function InfoTip({ children, label = "Keterangan" }) {
  const iconRef = useRef(null);
  const bodyRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);

  const place = useCallback(() => {
    const icon = iconRef.current;
    const body = bodyRef.current;
    if (!icon || !body) return;
    const r = icon.getBoundingClientRect();
    const w = body.offsetWidth;
    const h = body.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const up = r.bottom + 8 + h > vh - 8 && r.top - 8 - h > 8;
    const left = Math.min(Math.max(8, r.left - 10), vw - w - 8);
    setPos({
      left,
      top: up ? r.top - 8 - h : r.bottom + 8,
      "--arrow-x": `${r.left + r.width / 2 - left - 5}px`,
      up,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, place]);

  const show = () => setOpen(true);
  const hide = () => {
    setOpen(false);
    setPos(null);
  };

  return (
    <span
      ref={iconRef}
      className={s.infoTip}
      tabIndex={0}
      aria-label={label}
      onPointerEnter={show}
      onPointerLeave={hide}
      onFocus={show}
      onBlur={hide}
      onClick={(e) => {
        // Ketuk di HP membuka (tutup saat mengetuk di tempat lain = blur), tanpa memicu elemen
        // di belakangnya (mis. <summary>).
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.focus();
        show();
      }}
    >
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="8" cy="4.9" r="0.95" fill="currentColor" />
        <path d="M8 7.2v4.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span
        ref={bodyRef}
        role="tooltip"
        className={s.infoTipBody}
        data-open={open && pos ? "" : undefined}
        data-up={pos?.up ? "" : undefined}
        style={pos ? { left: pos.left, top: pos.top, "--arrow-x": pos["--arrow-x"] } : undefined}
      >
        {children}
      </span>
    </span>
  );
}
