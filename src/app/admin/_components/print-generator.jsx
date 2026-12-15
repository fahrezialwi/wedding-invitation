"use client";

import { useEffect, useRef, useState } from "react";
import { copyText } from "@/app/admin/_lib/wa-template";
import { MAX_BATCH, PRINT_TEMPLATES } from "@/app/admin/cetak/_templates/list";
import s from "@/app/admin/admin.module.css";
import Select from "@/components/ui/select";

const KEPADA = /^kepada\s*:\s*/i;

// Daftar nama (satu per baris) -> tamu. Awalan "kepada:" = keluarga Nasution (?kepada=).
// Baris kosong dibuang, nama kembar (tanpa beda huruf besar/kecil) hanya sekali.
const parseGuests = (text) => {
  const seen = new Set();
  const list = [];
  for (const line of text.split("\n")) {
    const kepada = KEPADA.test(line.trim());
    const name = line.trim().replace(KEPADA, "").trim().slice(0, 100);
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    list.push({ name, kepada });
  }
  return list;
};

// Link halaman cetak (/admin/cetak). Satu tamu: ?to= / ?kepada= (tanpa nama: ruang nama dibiarkan
// kosong untuk ditulis tangan). Banyak tamu: ?g= berulang, awalan "k|" untuk keluarga Nasution.
const printPath = ({ batch, name, param, guests, template }) => {
  const q = new URLSearchParams();
  if (template !== PRINT_TEMPLATES[0].id) q.set("template", template);
  if (batch) {
    for (const g of guests.slice(0, MAX_BATCH)) q.append("g", (g.kepada ? "k|" : "") + g.name);
  } else if (name.trim()) {
    q.set(param === "kepada" ? "kepada" : "to", name.trim());
  }
  const qs = q.toString();
  return qs ? `/admin/cetak?${qs}` : "/admin/cetak";
};

const HINTS = {
  1: "Saat mencetak: kertas A4, margin “Tidak ada”, dan centang “Grafis latar belakang”.",
  2: "Saat mencetak: kertas A4 lanskap, margin “Tidak ada”, cetak bolak-balik (balik di sisi pendek), centang “Grafis latar belakang”, lalu lipat dua.",
};

// Pembuat undangan cetak: satu tamu (ketik nama) atau banyak tamu sekaligus (daftar nama) ->
// pratinjau, cetak langsung, atau buka di tab baru.
export default function PrintGenerator({ base, sent = [], initialName = "", initialParam = "to" }) {
  const [batch, setBatch] = useState(false);
  const [name, setName] = useState(initialName);
  const [param, setParam] = useState(initialParam);
  const [list, setList] = useState("");
  const [template, setTemplate] = useState(PRINT_TEMPLATES[0].id);
  const [src, setSrc] = useState(() =>
    printPath({ batch: false, name: initialName, param: initialParam, guests: [], template: PRINT_TEMPLATES[0].id }),
  );
  const [height, setHeight] = useState(640);
  const [done, setDone] = useState(false);
  const frame = useRef(null);

  const guests = batch ? parseGuests(list) : [];
  const count = Math.min(guests.length, MAX_BATCH);
  const emptyBatch = batch && guests.length === 0;
  const path = printPath({ batch, name, param, guests, template });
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
  const fillFromSent = () => setList(sent.map((g) => (g.kepada ? `kepada: ${g.name}` : g.name)).join("\n"));
  const reset = () => (batch ? setList("") : setName(""));

  return (
    <div className={s.grid2}>
      <div className={s.formCard}>
        <h3 className={s.h3}>Buat undangan cetak</h3>
        <label className={s.label}>
          Template
          <Select
            className={s.input}
            value={template}
            onChange={setTemplate}
            options={PRINT_TEMPLATES.map((t) => ({ value: t.id, label: t.label }))}
          />
        </label>
        <label className={s.label}>
          Cetak untuk
          <Select
            className={s.input}
            value={batch ? "banyak" : "satu"}
            onChange={(v) => setBatch(v === "banyak")}
            options={[
              { value: "satu", label: "Satu tamu" },
              { value: "banyak", label: "Banyak tamu sekaligus" },
            ]}
          />
        </label>

        {batch ? (
          <>
            <label className={s.label}>
              Daftar nama tamu (satu nama per baris)
              <textarea
                className={s.input}
                rows={10}
                value={list}
                placeholder={"Irfan Rahmadi dan Keluarga\nkepada: Keluarga Besar Nasution"}
                onChange={(e) => setList(e.target.value)}
              />
            </label>
            <div className={s.actions}>
              <button type="button" className={s.buttonSmall} disabled={!sent.length} onClick={fillFromSent}>
                Ambil dari Undangan Terkirim ({sent.length})
              </button>
            </div>
            <p className={s.muted}>
              Awali dengan “kepada:” untuk tamu keluarga Nasution. Nama yang sama hanya dicetak sekali.
              {guests.length > 0 && <b>{` ${count} tamu = ${count} lembar kertas.`}</b>}
            </p>
            {guests.length > MAX_BATCH && (
              <p className={s.muted}>
                <b>{`Maksimal ${MAX_BATCH} tamu sekali cetak.`}</b>
                {` Yang dicetak hanya ${MAX_BATCH} nama pertama; sisanya cetak di putaran berikutnya.`}
              </p>
            )}
          </>
        ) : (
          <>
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
              <Select
                className={s.input}
                value={param}
                onChange={setParam}
                options={[
                  { value: "to", label: "?to= (umum)" },
                  { value: "kepada", label: "?kepada= (keluarga Nasution)" },
                ]}
              />
            </label>
          </>
        )}

        <div className={s.actions}>
          <button type="button" className={s.buttonSmall} disabled={emptyBatch} onClick={print}>
            {batch && count ? `Cetak ${count} tamu` : "Cetak / Simpan PDF"}
          </button>
          <a
            className={s.buttonSmall}
            aria-disabled={emptyBatch}
            href={emptyBatch ? undefined : path}
            target="_blank"
            rel="noopener noreferrer"
          >
            Buka di tab baru
          </a>
          {!batch && (
            <button type="button" className={s.buttonSmall} onClick={copy}>
              {done ? "Tersalin ✓" : "Salin link"}
            </button>
          )}
          <button type="button" className={s.reset} onClick={reset}>
            Kosongkan
          </button>
        </div>
        <p className={s.muted}>{HINTS[template]}</p>
      </div>
      <div className={s.formCard}>
        <h3 className={s.h3}>Pratinjau</h3>
        {emptyBatch ? (
          <p className={s.muted}>Isi daftar nama tamu untuk melihat pratinjau.</p>
        ) : (
          <iframe
            ref={frame}
            src={src}
            title="Pratinjau undangan cetak"
            onLoad={watch}
            style={{ width: "100%", height, border: 0, borderRadius: 8, background: "#d8dbcf" }}
          />
        )}
      </div>
    </div>
  );
}
