// Bagian template booklet (template 2): satu lembar A4 lanskap berisi dua halaman A5.
// Lembar dicetak bolak-balik (balik di sisi pendek) lalu dilipat dua:
//   sisi luar  = [hal. 4 sampul belakang | hal. 1 sampul depan]
//   sisi dalam = [hal. 2 | hal. 3]
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

// Satu halaman A5 (setengah lembar).
export function Page({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  return (
    <section aria-label={label} className={cn("relative h-full w-[148.5mm] shrink-0 overflow-hidden", className)}>
      {children}
    </section>
  );
}

// Lembar A4 lanskap berisi dua halaman A5. Garis lipat hanya tampil di layar.
export function Sheet({ children, label, className }: { children: ReactNode; label: string; className?: string }) {
  return (
    <article
      aria-label={label}
      className={cn(
        "print-sheet is-landscape relative flex h-[210mm] w-[297mm] shrink-0 overflow-hidden bg-[#f7f8f3] text-[#304c35] shadow-[0_18px_50px_#2a3a2a40]",
        className,
      )}
    >
      {children}
      <div aria-hidden="true" className="no-print absolute inset-y-0 left-1/2 border-l border-dashed border-[#30403055]" />
    </article>
  );
}

export function SideLabel({ children }: { children: ReactNode }) {
  return <p className="no-print m-0 mt-6 mb-2 font-body text-[12px] font-semibold text-[#304c35]">{children}</p>;
}

// Dua lembar booklet lengkap dengan label sisi (label hanya tampil di layar).
export function Booklet({ outside, inside }: { outside: [ReactNode, ReactNode]; inside: [ReactNode, ReactNode] }) {
  return (
    <>
      <SideLabel>{"Sisi luar: halaman 4 (sampul belakang) | halaman 1 (sampul depan)"}</SideLabel>
      <Sheet label="Sisi luar booklet">{outside}</Sheet>
      <SideLabel>{"Sisi dalam: halaman 2 | halaman 3"}</SideLabel>
      <Sheet label="Sisi dalam booklet">{inside}</Sheet>
    </>
  );
}
