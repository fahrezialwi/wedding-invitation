"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import s from "@/app/admin/admin.module.css";

// Kerangka modal: <dialog> bawaan peramban (lapisan teratas, Esc menutup, latar diredupkan).
function Dialog({ dialogRef, title, onClose, children }) {
  return (
    <dialog
      ref={dialogRef}
      className={s.modal}
      onClose={onClose}
      // Klik di latar gelap (di luar kotak) menutup modal.
      onMouseDown={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      // Tombol mana pun di dalam modal yang diberi data-close (mis. Batal) menutup modal.
      onClick={(e) => e.target.closest("[data-close]") && e.currentTarget.close()}
    >
      <div className={s.modalHead}>
        <h3 className={s.h3}>{title}</h3>
        <button type="button" className={s.modalClose} aria-label="Tutup" onClick={() => dialogRef.current.close()}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}

// Tombol yang membuka modal. Isi modal baru dirender saat dibuka, agar tabel tetap ringan.
// tip = tooltip & nama tombol untuk tombol ikon (label berupa ikon).
export function ModalButton({ label, title, className, tip, children }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (open) {
      ref.current.showModal();
      ref.current.querySelector("input:not([type=hidden]), textarea")?.focus();
    }
  }, [open]);
  return (
    <>
      <button
        type="button"
        className={className}
        data-open={open || undefined}
        data-tip={tip}
        aria-label={tip}
        onClick={() => setOpen(true)}
      >
        {label}
      </button>
      {open && (
        <Dialog dialogRef={ref} title={title} onClose={() => setOpen(false)}>
          {children}
        </Dialog>
      )}
    </>
  );
}

// Modal yang dibuka lewat alamat (mis. ?edit=12); menutupnya kembali ke closeHref.
export function RouteModal({ title, closeHref, children }) {
  const ref = useRef(null);
  const router = useRouter();
  useEffect(() => {
    if (!ref.current.open) {
      ref.current.showModal();
      ref.current.querySelector("input:not([type=hidden]), textarea")?.focus();
    }
  }, []);
  return (
    <Dialog dialogRef={ref} title={title} onClose={() => router.replace(closeHref, { scroll: false })}>
      {children}
    </Dialog>
  );
}
