"use client";

import { useState } from "react";

// Tombol salin teks ke clipboard (link undangan / pesan WhatsApp).
export default function CopyButton({ text, label = "Salin", className }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const t = document.createElement("textarea");
          t.value = text;
          document.body.append(t);
          t.select();
          document.execCommand("copy");
          t.remove();
        }
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? "Tersalin ✓" : label}
    </button>
  );
}
