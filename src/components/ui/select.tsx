"use client";

// Dropdown buatan sendiri pengganti <select> bawaan peramban, supaya di HP tampilannya tetap
// mengikuti desain (bukan roda/daftar bawaan iOS/Android).
// - Bisa terkendali (value + onChange) atau tidak (defaultValue).
// - name => nilai ikut terkirim lewat <input type="hidden">; saat berubah, input itu memicu event
//   "change" yang menggelembung, jadi formulir filter otomatis (AutoFilter) tetap jalan.
// - Daftar pilihan dirender lewat portal (di dalam <dialog> bila pemicunya di modal) agar tidak
//   terpotong overflow, dan menempel ke pemicu saat halaman digulir.
// - Keyboard: panah atas/bawah, Home/End, Enter/Spasi, Esc, Tab, dan ketik huruf awal.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./select.module.css";

export type SelectOption = { value: string; label: ReactNode; text?: string; disabled?: boolean };

type Props = {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
  /** Hanya tampilan (mis. kerangka loading): tidak bisa dibuka. */
  readOnly?: boolean;
  tabIndex?: number;
  variant?: "admin" | "invite";
  "aria-label"?: string;
};

const textOf = (o: SelectOption) => (o.text ?? (typeof o.label === "string" ? o.label : String(o.value))).toLowerCase();

export default function Select({
  options,
  value,
  defaultValue,
  onChange,
  name,
  id,
  className,
  disabled,
  readOnly,
  tabIndex,
  variant = "admin",
  "aria-label": ariaLabel,
}: Props) {
  const controlled = value !== undefined;
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? "");
  const current = controlled ? value : inner;
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === current),
  );
  const selected = options[selectedIndex];

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(selectedIndex);
  const [pos, setPos] = useState<CSSProperties | null>(null);
  const [host, setHost] = useState<Element | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();
  const optId = (i: number) => `${listId}-o${i}`;

  // Letak daftar: di bawah pemicu, atau di atas bila ruang bawah tidak cukup.
  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const want = Math.min(300, options.length * 40 + 10);
    const below = vh - r.bottom - 8;
    const above = r.top - 8;
    const up = below < want && above > below;
    const width = Math.min(Math.max(r.width, 180), vw - 16);
    const left = Math.min(Math.max(8, r.left), vw - width - 8);
    const font = getComputedStyle(el).fontFamily;
    setPos({
      left,
      width,
      fontFamily: font,
      maxHeight: Math.max(120, Math.min(300, up ? above : below)),
      ...(up ? { bottom: vh - r.top + 4 } : { top: r.bottom + 4 }),
    });
  }, [options.length]);

  const openList = () => {
    if (disabled || readOnly) return;
    setHost(triggerRef.current?.closest("dialog") ?? document.body);
    setActive(selectedIndex);
    place();
    setOpen(true);
  };
  const close = (focus = true) => {
    setOpen(false);
    if (focus) triggerRef.current?.focus();
  };

  const choose = (i: number) => {
    const o = options[i];
    if (!o || o.disabled) return;
    close();
    if (o.value === current) return;
    if (!controlled) setInner(o.value);
    onChange?.(o.value);
    // Beri tahu formulir (mis. filter otomatis) seperti <select> asli.
    const input = hiddenRef.current;
    if (input) {
      input.value = o.value;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
  };

  useLayoutEffect(() => {
    if (!open) return;
    place();
    const onMove = () => place();
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open, place]);

  // Klik/sentuh di luar menutup daftar.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || listRef.current?.contains(t)) return;
      close(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open]);

  // Pilihan aktif selalu terlihat di dalam daftar.
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const move = (from: number, step: number) => {
    let i = from;
    for (let n = 0; n < options.length; n++) {
      i = (i + step + options.length) % options.length;
      if (!options[i].disabled) return i;
    }
    return from;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || readOnly) return;
    const k = e.key;
    if (!open) {
      if (k === "ArrowDown" || k === "ArrowUp" || k === "Enter" || k === " ") {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (k === "ArrowDown") setActive((a) => move(a, 1));
    else if (k === "ArrowUp") setActive((a) => move(a, -1));
    else if (k === "Home") setActive(move(-1, 1));
    else if (k === "End") setActive(move(options.length, -1));
    else if (k === "Enter" || k === " ") choose(active);
    else if (k === "Escape") close();
    else if (k === "Tab") return close(false);
    else if (k.length === 1 && /\S/.test(k)) {
      // Ketik huruf awal untuk lompat ke pilihan yang cocok.
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : "") + k.toLowerCase(), at: now };
      const i = options.findIndex((o) => !o.disabled && textOf(o).startsWith(typed.current.text));
      if (i >= 0) setActive(i);
    } else return;
    e.preventDefault();
  };

  const v = variant === "invite" ? styles.invite : styles.admin;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        className={`${styles.trigger} ${v} ${className ?? ""}`}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? optId(active) : undefined}
        aria-label={ariaLabel}
        aria-disabled={disabled || undefined}
        disabled={disabled}
        tabIndex={tabIndex}
        data-open={open || undefined}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
      >
        <span className={styles.value}>{selected?.label}</span>
        <svg className={styles.chevron} viewBox="0 0 12 8" width="12" height="8" aria-hidden="true">
          <path
            d="M1 1.5l5 5 5-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {name && <input ref={hiddenRef} type="hidden" name={name} value={current} disabled={disabled} />}
      {open &&
        host &&
        pos &&
        createPortal(
          <ul ref={listRef} id={listId} role="listbox" className={`${styles.list} ${v}`} style={pos} tabIndex={-1}>
            {options.map((o, i) => (
              <li
                key={o.value}
                id={optId(i)}
                data-i={i}
                role="option"
                aria-selected={i === selectedIndex}
                aria-disabled={o.disabled || undefined}
                className={`${styles.option} ${i === active ? styles.active : ""}`}
                onPointerEnter={() => !o.disabled && setActive(i)}
                onClick={() => choose(i)}
              >
                <span className={styles.optionText}>{o.label}</span>
                {i === selectedIndex && (
                  <svg className={styles.check} viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                    <path
                      d="M3.5 8.5l3 3 6-7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </li>
            ))}
          </ul>,
          host,
        )}
    </>
  );
}
