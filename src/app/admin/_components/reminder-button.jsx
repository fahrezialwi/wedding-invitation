"use client";

import { useState } from "react";
import { copyText } from "@/app/admin/_lib/wa-template";
import s from "@/app/admin/admin.module.css";

// Salin pesan pengingat RSVP (siap ditempel di WhatsApp) untuk satu penerima link.
export default function ReminderButton({ text }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={s.buttonSmall}
      title={text}
      onClick={async () => {
        await copyText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? "Tersalin ✓" : "Salin pengingat"}
    </button>
  );
}
