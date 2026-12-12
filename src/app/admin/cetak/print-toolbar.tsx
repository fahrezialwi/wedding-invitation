"use client";

import { useEffect, type ReactNode } from "react";

// Tombol cetak di atas lembar (tidak ikut tercetak) dan pengecil lembar agar muat di layar HP.
// widthMm = lebar lembar template (A4 tegak 210mm, A4 lanskap 297mm).
export function PrintToolbar({ widthMm, hint }: { widthMm: number; hint: ReactNode }) {
  useEffect(() => {
    // Di pratinjau admin (iframe) baris petunjuk & tombol disembunyikan; admin punya tombolnya sendiri.
    if (window.self !== window.top) document.documentElement.classList.add("print-framed");
    const sheetPx = (widthMm / 25.4) * 96;
    const fit = () => {
      const zoom = Math.min(1, (window.innerWidth - 32) / sheetPx);
      document.documentElement.style.setProperty("--sheet-zoom", String(zoom));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [widthMm]);

  return (
    <div
      className="no-print mb-5 flex w-full flex-wrap items-center justify-between gap-3 px-4 font-body text-[12px] text-[#304c35]"
      style={{ maxWidth: `${widthMm}mm` }}
    >
      <p className="m-0 max-w-[150mm] leading-[1.5]">{hint}</p>
      <button
        type="button"
        onClick={() => window.print()}
        className="rounded-[10px] border-0 bg-[#304c35] px-[18px] py-[11px] text-[11px] font-semibold text-white shadow-[0_5px_15px_#304c3530] hover:bg-[#3d5e43]"
      >
        {"Cetak / Simpan PDF"}
      </button>
    </div>
  );
}
