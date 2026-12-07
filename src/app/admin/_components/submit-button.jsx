"use client";

import { useFormStatus } from "react-dom";

// Tombol kirim formulir yang menampilkan tanda sedang diproses (mis. "Menyimpan…").
export default function SubmitButton({ className, pendingText = "Menyimpan…", children }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending} aria-busy={pending}>
      {pending ? pendingText : children}
    </button>
  );
}
