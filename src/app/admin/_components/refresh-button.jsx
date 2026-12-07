"use client";

// Muat ulang data admin dari database tanpa memuat ulang seluruh halaman (filter & tab tetap).
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import s from "@/app/admin/admin.module.css";

export default function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className={s.linkButton}
      disabled={pending}
      aria-busy={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <span className={pending ? s.refreshIconSpin : s.refreshIcon} aria-hidden="true">
        ↻
      </span>
      {pending ? "Memuat…" : "Refresh data"}
    </button>
  );
}
