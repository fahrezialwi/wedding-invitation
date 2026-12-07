import { cn } from "@/lib/cn";

// Tombol undangan: hijau tua (solid) atau garis tepi (outline). Ikon di dalamnya 13px.
export const button = (variant: "solid" | "outline" = "solid", className?: string) =>
  cn(
    "inline-flex max-w-full items-center justify-center gap-2 rounded-[10px] px-[18px] py-[11px] min-h-[39px]",
    "font-body text-[10px] leading-[1.2] font-semibold tracking-[.15px] normal-case no-underline",
    "shadow-[0_5px_15px_#304c3510] [transition:translate_.25s,background_.25s,box-shadow_.25s]",
    "hover:-translate-y-0.5 hover:shadow-[0_8px_20px_#304c3520] [&_svg]:size-[13px] [&_svg]:shrink-0",
    variant === "solid"
      ? "border-0 border-[#304c35] bg-[#304c35] text-white hover:bg-[#3d5e43]"
      : "border border-solid border-[#304c35] bg-[#ffffffb0] text-[#304c35] hover:bg-[#e6e7d5]",
    className,
  );

// Permukaan kartu krem dengan garis emas tebal di kiri (sapaan, mempelai, acara, dst.).
export const cardSurface =
  "border border-solid border-(--modern-border) border-l-[3px] border-l-[#ac9b63] bg-(--modern-card) shadow-(--modern-shadow)";

// Paragraf pengantar di bawah judul bagian.
export const lead = "max-w-none font-body";
