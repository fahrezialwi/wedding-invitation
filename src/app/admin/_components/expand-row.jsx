"use client";

// Baris tabel yang bisa dibuka untuk menampilkan rincian di bawahnya.
// cells = isi <td> baris utama (dari server); toggleAt = indeks kolom tempat tombol buka/tutup;
// isi kolom itu dibungkus <td> di sini; toggleLabel = teks tombol; detail = isi baris rincian (selebar tabel).
import { Children, useId, useState } from "react";
import s from "@/app/admin/admin.module.css";

export function ExpandRow({ cells, toggleAt, toggleLabel, toggleTip, toggleFooter, detail, cols }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const list = Children.toArray(cells);
  return (
    <>
      <tr className={open ? s.rowOpen : undefined}>
        {list.map((cell, i) =>
          i === toggleAt ? (
            <td key={i} className={s.nowrap}>
              {cell}
              {detail && (
                <button
                  type="button"
                  className={s.expandButton}
                  aria-expanded={open}
                  aria-controls={id}
                  title={toggleTip}
                  onClick={() => setOpen((v) => !v)}
                >
                  <span aria-hidden="true" className={s.expandCaret}>
                    ▸
                  </span>
                  {toggleLabel}
                </button>
              )}
              {toggleFooter}
            </td>
          ) : (
            cell
          ),
        )}
      </tr>
      {detail && open && (
        <tr id={id} className={s.detailRow}>
          <td colSpan={cols}>{detail}</td>
        </tr>
      )}
    </>
  );
}
