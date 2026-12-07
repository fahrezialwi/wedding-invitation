import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Nama font tema (font-body, font-heading, ...) dikenali sebagai font-family, bukan ketebalan.
// Ukuran huruf (text-[11px]) tidak menghapus line-height (leading-*) yang ditulis sebelumnya.
const twMerge = extendTailwindMerge({
  extend: { theme: { font: ["body", "heading", "serif", "script"] } },
  override: { conflictingClassGroups: { "font-size": [] } },
});

// Gabungkan class Tailwind; class yang belakangan menimpa yang bertabrakan (mis. p-4 lalu p-2).
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
