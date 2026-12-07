"use client";

import { createContext, useContext, useId, useMemo, useState } from "react";
import s from "./admin.module.css";

// Daftar nama dikirim sekali untuk satu tabel, bukan per baris.
const NamesContext = createContext([]);
export function NamesProvider({ names, children }) {
  return <NamesContext.Provider value={names}>{children}</NamesContext.Provider>;
}

// Pengganti <datalist>: daftar bawaan peramban terlalu tinggi dan tidak bisa diberi gaya.
export default function NameCombobox({ name, options, defaultValue = "", placeholder, required, maxLength = 100, className, exclude }) {
  const fromContext = useContext(NamesContext);
  const all = options ?? fromContext;
  const id = useId();
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const matches = useMemo(() => {
    const q = value.trim().toLowerCase();
    return all.filter((n) => n !== exclude && (!q || n.toLowerCase().includes(q)));
  }, [all, value, exclude]);

  const pick = (n) => {
    setValue(n);
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      const next = Math.max(0, Math.min(matches.length - 1, active + step));
      setActive(next);
      document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && open && active >= 0 && matches[active]) {
      e.preventDefault();
      pick(matches[active]);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div className={s.combo}>
      <input
        name={name}
        value={value}
        required={required}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        className={className}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {open && matches.length > 0 && (
        <ul id={`${id}-list`} role="listbox" className={s.comboList}>
          {matches.map((n, i) => (
            <li
              key={n}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? s.comboActive : undefined}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(n);
              }}
              onMouseEnter={() => setActive(i)}
            >
              {n}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
