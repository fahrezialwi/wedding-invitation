"use client";

import { useState } from "react";
import { copyText } from "@/app/admin/_lib/wa-template";
import { BellIcon, CheckIcon } from "@/app/admin/_components/action-icons";
import s from "@/app/admin/admin.module.css";

// Salin pesan pengingat RSVP (siap ditempel di WhatsApp) untuk satu penerima link.
// icon = tombol ikon kecil dengan tooltip (dipakai di kolom Aksi tabel).
export default function ReminderButton({ text, icon }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={icon ? s.iconButtonPrimary : s.buttonSmall}
      title={icon ? undefined : text}
      aria-label={icon ? "Salin pengingat" : undefined}
      data-tip={icon ? (done ? "Tersalin ✓" : "Salin pengingat") : undefined}
      onClick={async () => {
        await copyText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      {icon ? done ? <CheckIcon /> : <BellIcon /> : done ? "Tersalin ✓" : "Salin pengingat"}
    </button>
  );
}
