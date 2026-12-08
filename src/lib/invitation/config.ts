// Isi undangan dari wedding.json beserta turunan (tanggal, label jam, nama tamu dari link).
import wedding from "@/config/wedding.json";

export type WeddingConfig = typeof wedding & { music?: string };
export const config: WeddingConfig = wedding;

export const weddingDate = (c: WeddingConfig, time = "12:00") => new Date(`${c.date}T${time}:00+07:00`);

const fmt = (c: WeddingConfig, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", ...options }).format(weddingDate(c));

export const couple = (c: WeddingConfig) => `${c.bride} & ${c.groom}`;
export const fullDate = (c: WeddingConfig) =>
  fmt(c, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
// Akad & Resepsi digabung dalam satu kartu.
export const eventLabel = (c: WeddingConfig) => `${c.akadStart.replace(":", ".")} WIB – selesai`;

// Tamu dari ?to= atau ?kepada=. Keduanya sama, tetapi ?kepada= dipakai untuk tamu keluarga
// Nasution sehingga nama orang tua mempelai pria memakai versi Nasution.
export type Guest = { name: string; invitedTo: string; nasution: boolean };
export const DEFAULT_GUEST: Guest = { name: "Tamu Undangan", invitedTo: "", nasution: false };

export function guestFromUrl(params: URLSearchParams): Guest {
  const invitedTo = (params.get("kepada") || params.get("to") || "").trim().slice(0, 100);
  return { name: invitedTo || "Tamu Undangan", invitedTo, nasution: params.has("kepada") };
}
