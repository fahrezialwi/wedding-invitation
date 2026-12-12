// Format tampilan, label, dan konstanta bersama halaman admin.
import { PAGE_SIZE } from "@/app/admin/_lib/queries";

export const TABS = [
  ["beranda", "Beranda"],
  ["pengunjung", "Pengunjung"],
  ["undangan-terkirim", "Undangan Terkirim"],
  ["rsvp-ucapan", "RSVP & Ucapan"],
  ["aktivitas-klik", "Aktivitas Klik"],
  ["template-undangan", "Template Undangan WA"],
  ["cetak-undangan", "Template Undangan Cetak"],
];

// Nama tab lama tetap diterima agar tautan/bookmark lama tidak rusak.
export const OLD_TABS = {
  rangkuman: "beranda",
  terkirim: "undangan-terkirim",
  ucapan: "rsvp-ucapan",
  klik: "aktivitas-klik",
  undangan: "template-undangan",
};

// Urutan section di halaman undangan (untuk grafik "sampai mana tamu menggulir").
export const SECTIONS = [
  ["home", "Pembuka"],
  ["mempelai", "Mempelai"],
  ["acara", "Wedding Event"],
  ["tanggal", "Save the Date"],
  ["galeri", "Galeri"],
  ["live", "Live Streaming"],
  ["behind-story", "Behind the Story"],
  ["hadiah", "Hadiah"],
  ["rsvp", "RSVP"],
  ["penutup", "Penutup"],
];

export const waktu = (v) =>
  new Date(v).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }) + " WIB";

// "2026-12-06" -> "6 Des" (tanggal kalender, tanpa geser zona waktu).
export const calDate = (iso, opt) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("id-ID", { timeZone: "UTC", ...opt });
};

export const tanggalPendek = (iso) => calDate(iso, { day: "numeric", month: "short" });

export const tanggalPanjang = (iso) => calDate(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

// 75 -> "1 mnt 15 dtk"
export const durasi = (sec) => {
  const n = Math.round(Number(sec) || 0);
  if (!n) return "—";
  const m = Math.floor(n / 60);
  return m ? `${m} mnt ${n % 60} dtk` : `${n} dtk`;
};

// Ringkas user agent jadi "Android · WhatsApp" dan sejenisnya.
export function perangkat(ua = "") {
  const os = /iPhone|iPad/.test(ua)
    ? "iPhone/iPad"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS/.test(ua)
          ? "Mac"
          : /Linux/.test(ua)
            ? "Linux"
            : "Lainnya";
  const app = /WhatsApp/.test(ua)
    ? "WhatsApp"
    : /Instagram/.test(ua)
      ? "Instagram"
      : /FBAN|FBAV/.test(ua)
        ? "Facebook"
        : /Line\//.test(ua)
          ? "LINE"
          : /Edg\//.test(ua)
            ? "Edge"
            : /SamsungBrowser/.test(ua)
              ? "Samsung"
              : /CriOS|Chrome/.test(ua)
                ? "Chrome"
                : /Firefox|FxiOS/.test(ua)
                  ? "Firefox"
                  : /Safari/.test(ua)
                    ? "Safari"
                    : "";
  return app ? `${os} · ${app}` : os;
}

export const KIND = { tamu: "Tamu", meta: "Pratinjau IG", wa: "Pratinjau WA", server: "Server" };

// Lewat mana undangan terdeteksi terkirim.
export const lewat = (g) =>
  g.wa_perkiraan
    ? "WhatsApp (perkiraan)"
    : [g.lewat_meta && "Instagram", g.lewat_wa && "WhatsApp"].filter(Boolean).join(" & ") || "pemindai link";

export const SENT_STATUS = { belum: "Belum dibuka", dibuka: "Sudah dibuka", rsvp: "Sudah RSVP" };

// Pilihan filter tambahan (dari kotak ringkasan) selain status di atas.
Object.assign(SENT_STATUS, {
  pernah: "Pernah dibuka tamu",
  kembali: "Dibuka lebih dari sekali",
  ig: "Undangan via IG",
  wa: "Undangan via WA",
});

export const RSVP_STATUS = { hadir: "Hadir", tidak: "Tidak hadir", ucapan: "Ada ucapan" };

export const lokasi = (v) => [v.city, v.region, v.country].filter(Boolean).join(", ") || "—";

// Nomor halaman dari query string (mis. ?hal=2), minimal 1.
export const pageOf = (params, name) => Math.max(1, Number.parseInt(params?.[name], 10) || 1);

// Jumlah baris per halaman dari ?per= (10/25/50); berlaku untuk semua tabel di menu itu.
export const PER_OPTIONS = [10, 25, 50];

export const perOf = (params) => {
  const n = Number.parseInt(params?.per, 10);
  return PER_OPTIONS.includes(n) ? n : PAGE_SIZE;
};

// Total baris hasil filter (kolom _total dari count(*) OVER()).
export const totalOf = (rows) => rows[0]?._total ?? 0;

// Semua parameter halaman (hal, hal_aktivitas, ...) — direset saat jumlah per halaman diganti.
export const isPageParam = (k) => k === "hal" || k.startsWith("hal_");

export const EVENT_LABEL = { section: "Melihat section", duration: "Lama membaca", music: "Musik", video: "Video" };

export const sectionName = Object.fromEntries(SECTIONS);

export const SECTION_LABEL = Object.fromEntries(SECTIONS);

export const jam = (v) =>
  new Date(v).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" });
