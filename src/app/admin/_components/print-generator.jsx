"use client";

import { useEffect, useRef, useState } from "react";
import { copyText } from "@/app/admin/_lib/wa-template";
import { PRINT_TEMPLATES } from "@/app/admin/cetak/_templates/list";
import s from "@/app/admin/admin.module.css";

// Link halaman cetak (/admin/cetak). Tanpa nama: kolom "Kepada Yth." dibiarkan bertitik untuk ditulis tangan.
const printPath = (name, param, template) => {
  const q = new URLSearchParams();
  const n = name.trim();
  if (n) q.set(param === "kepada" ? "kepada" : "to", n);
  if (template !== PRINT_TEMPLATES[0].id) q.set("template", template);
  const qs = q.toString();
  return qs ? `/admin/cetak?${qs}` : "/admin/cetak";
};

// Pembuat undangan cetak A4: ketik nama -> pratinjau lembar, cetak langsung, atau buka di tab baru.
export default function PrintGenerator({ base }) {
  const [name, setName] = useState("");
  const [param, setParam] = useState("to");
  const [template, setTemplate] = useState(PRINT_TEMPLATES[0].id);
  const [src, setSrc] = useState("/admin/cetak");
  const [height, setHeight] = useState(640);
  const [done, setDone] = useState(false);
  const frame = useRef(null);

  const path = printPath(name, param, template);
  // Pratinjau dimuat ulang setelah berhenti mengetik sebentar, bukan tiap huruf.
  useEffect(() => {
    const t = setTimeout(() => setSrc(path), 450);
    return () => clearTimeout(t);
  }, [path]);

  // Tinggi iframe mengikuti isi halaman cetak (lembar mengecil sesuai lebar iframe).
  const observer = useRef(null);
  const watch = () => {
    observer.current?.disconnect();
    const body = frame.current?.contentDocument?.body;
    if (!body) return;
    const ro = new ResizeObserver(() => setHeight(body.scrollHeight));
    ro.observe(body);
    observer.current = ro;
  };
  useEffect(() => () => observer.current?.disconnect(), []);

  const print = () => frame.current?.contentWindow?.print();
  const copy = async () => {
    await copyText(base + path);
    setDone(true);
    setTimeout(() => setDone(false), 1800);
  };

  return (
    <div className={s.grid2}>
      <div className={s.formCard}>
        <h3 className={s.h3}>Buat undangan cetak (A4)</h3>
        <label className={s.label}>
          Template
          <select className={s.input} value={template} onChange={(e) => setTemplate(e.target.value)}>
            {PRINT_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className={s.label}>
          Nama tamu
          <input
            className={s.input}
            value={name}
            maxLength={100}
            placeholder="Kosongkan untuk ditulis tangan"
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </label>
        <label className={s.label}>
          Jenis undangan
          <select className={s.input} value={param} onChange={(e) => setParam(e.target.value)}>
            <option value="to">?to= (umum)</option>
            <option value="kepada">?kepada= (keluarga Nasution)</option>
          </select>
        </label>
        <div className={s.actions}>
          <button type="button" className={s.buttonSmall} onClick={print}>
            Cetak / Simpan PDF
          </button>
          <a className={s.buttonSmall} href={path} target="_blank" rel="noopener noreferrer">
            Buka di tab baru
          </a>
          <button type="button" className={s.buttonSmall} onClick={copy}>
            {done ? "Tersalin ✓" : "Salin link"}
          </button>
          <button type="button" className={s.reset} onClick={() => setName("")}>
            Kosongkan
          </button>
        </div>
        <p className={s.muted}>
          Saat mencetak: kertas A4, margin “Tidak ada”, dan centang “Grafis latar belakang”.
        </p>
      </div>
      <div className={s.formCard}>
        <h3 className={s.h3}>Pratinjau</h3>
        <iframe
          ref={frame}
          src={src}
          title="Pratinjau undangan cetak"
          onLoad={watch}
          style={{ width: "100%", height, border: 0, borderRadius: 8, background: "#d8dbcf" }}
        />
      </div>
    </div>
  );
}
