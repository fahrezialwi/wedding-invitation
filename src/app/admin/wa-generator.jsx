"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { recordInvite } from "./actions";
import { inviteLink, waMessage, waUrl } from "./wa-template";
import s from "./admin.module.css";

// Pembuat pesan undangan WA: ketik nama -> pesan siap disalin/dikirim.
// Setiap kali disalin/dikirim, undangan dicatat agar statusnya (dibuka/RSVP) bisa dipantau.
export default function WaGenerator({ base }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [sapaan, setSapaan] = useState("");
  const [sapaanEdited, setSapaanEdited] = useState(false);
  const [keluarga, setKeluarga] = useState(true);
  const [param, setParam] = useState("to");
  const [phone, setPhone] = useState("");
  const [done, setDone] = useState("");

  const autoSapaan = name.trim() ? `${name.trim()}${keluarga ? " dan Keluarga" : ""}` : "";
  const greeting = sapaanEdited ? sapaan : autoSapaan;
  const link = name.trim() ? inviteLink(base, name, param) : "";
  const text = link ? waMessage(greeting || name, link) : "";

  const record = async (what) => {
    setDone(what);
    setTimeout(() => setDone(""), 1800);
    await recordInvite({ name: name.trim(), greeting, param, phone });
    router.refresh();
  };
  const copy = async (value, what) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const t = document.createElement("textarea");
      t.value = value;
      document.body.append(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    await record(what);
  };
  const reset = () => {
    setName("");
    setSapaan("");
    setSapaanEdited(false);
    setPhone("");
  };

  return (
    <div className={s.grid2}>
      <div className={s.formCard}>
        <h3 className={s.h3}>Buat undangan WA</h3>
        <label className={s.label}>
          Nama di link
          <input
            className={s.input}
            value={name}
            maxLength={100}
            placeholder="mis. Irfan Rahmadi"
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </label>
        <label className={s.check}>
          <input type="checkbox" checked={keluarga} onChange={(e) => setKeluarga(e.target.checked)} />
          Tambahkan “dan Keluarga” di sapaan
        </label>
        <label className={s.label}>
          Sapaan (boleh diubah)
          <input
            className={s.input}
            value={greeting}
            maxLength={150}
            placeholder="mis. Irfan Rahmadi dan Keluarga"
            onChange={(e) => {
              setSapaan(e.target.value);
              setSapaanEdited(true);
            }}
          />
        </label>
        <div className={s.row}>
          <label className={s.label}>
            Jenis link
            <select className={s.input} value={param} onChange={(e) => setParam(e.target.value)}>
              <option value="to">?to= (umum)</option>
              <option value="kepada">?kepada= (keluarga Nasution)</option>
            </select>
          </label>
          <label className={s.label}>
            No. WhatsApp (opsional)
            <input
              className={s.input}
              value={phone}
              inputMode="tel"
              placeholder="0812xxxx"
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
        </div>
        <div className={s.actions}>
          <button type="button" className={s.buttonSmall} disabled={!text} onClick={() => copy(text, "pesan")}>
            {done === "pesan" ? "Tersalin ✓" : "Salin pesan"}
          </button>
          <a
            className={s.buttonSmall}
            aria-disabled={!text}
            href={text ? waUrl(phone, text) : undefined}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => (text ? record("wa") : e.preventDefault())}
          >
            {phone ? "Kirim WA" : "Kirim WA (pilih kontak)"}
          </a>
          <button type="button" className={s.buttonSmall} disabled={!link} onClick={() => copy(link, "link")}>
            {done === "link" ? "Tersalin ✓" : "Salin link saja"}
          </button>
          <button type="button" className={s.reset} onClick={reset}>
            Kosongkan
          </button>
        </div>
      </div>
      <div className={s.formCard}>
        <h3 className={s.h3}>Pratinjau pesan</h3>
        <pre className={s.preview}>{text || "Ketik nama untuk melihat pesan."}</pre>
      </div>
    </div>
  );
}
