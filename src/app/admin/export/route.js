// Ekspor CSV (bisa dibuka di Excel / Google Sheets). Hanya untuk admin yang sudah masuk.
import { neon } from "@neondatabase/serverless";
import { isLoggedIn } from "@/app/admin/_lib/auth";
import { APP_NAMA, lewat } from "@/app/admin/_lib/format";
import { fetchClicks, fetchEvents, fetchRsvp, fetchSent, fetchVisits, readFilters } from "@/app/admin/_lib/queries";

const MAX_ROWS = 50000;

const wib = (v) =>
  v ? new Date(v).toLocaleString("sv-SE", { timeZone: "Asia/Jakarta", hour12: false }).slice(0, 16) : "";

// Kolom per jenis ekspor: [judul, fungsi nilai].
const COLUMNS = {
  rsvp: [
    ["Waktu (WIB)", (r) => wib(r.created_at)],
    ["Nama", (r) => r.name],
    ["Penerima link", (r) => r.invited_to],
    ["Param", (r) => (r.is_nasution ? "kepada" : r.invited_to ? "to" : "")],
    ["Kehadiran", (r) => (r.attendance === "yes" ? "Hadir" : "Tidak hadir")],
    ["Jumlah orang", (r) => (r.attendance === "yes" ? r.pax : 0)],
    ["Ucapan", (r) => r.message],
    ["Diubah (kali)", (r) => r.edit_count || 0],
    ["Terakhir diubah (WIB)", (r) => wib(r.updated_at)],
  ],
  pengunjung: [
    ["Waktu (WIB)", (r) => wib(r.created_at)],
    ["Penerima link", (r) => r.invited_to],
    ["Param", (r) => r.param],
    ["Kota", (r) => r.city],
    ["Wilayah", (r) => r.region],
    ["Negara", (r) => r.country],
    ["Latitude", (r) => r.latitude],
    ["Longitude", (r) => r.longitude],
    ["IP", (r) => r.ip],
    ["User agent", (r) => r.user_agent],
    ["Referrer", (r) => r.referrer],
    ["URL", (r) => r.url],
    ["Session", (r) => r.session_id],
    [
      "Sumber",
      (r) =>
        ({ tamu: "Tamu", meta: "Pratinjau Instagram", wa: "Pratinjau WhatsApp", server: "Server/pemindai" })[r.kind],
    ],
  ],
  klik: [
    ["Waktu (WIB)", (r) => wib(r.created_at)],
    ["Penerima link", (r) => r.invited_to],
    ["Param", (r) => r.param],
    ["Tombol", (r) => r.label],
    ["ID elemen", (r) => r.element_id],
    ["Section", (r) => r.section],
    ["Tujuan", (r) => r.href],
    ["IP", (r) => r.ip],
    ["Session", (r) => r.session_id],
  ],
  undangan: [
    ["Penerima link", (r) => r.invited_to],
    ["Param", (r) => r.param],
    ["Dikirim (WIB)", (r) => wib(r.dikirim)],
    ["Lewat", (r) => (r.dikirim ? lewat(r).replace(/^pemindai/, "Pemindai") : "")],
    ["Dikirim oleh", (r) => r.dikirim_oleh?.nama || ""],
    ["Device pengirim", (r) => r.hp_pengirim?.nama || (r.hp_pengirim?.milik ? `Device ${r.hp_pengirim.milik}` : "")],
    ["IP device pengirim", (r) => r.hp_pengirim?.ip || ""],
    ["Diteruskan via", (r) => (r.diteruskan || []).map((a) => APP_NAMA[a]).join(" & ")],
    ["Link baru dibuat untuk", (r) => (r.link_baru || []).map((l) => l.nama).join(", ")],
    ["Status", (r) => ({ belum: "Belum dibuka", dibuka: "Sudah dibuka", rsvp: "Sudah RSVP" })[r.status]],
    ["Dibuka tamu (kali)", (r) => r.dibuka],
    ["Pertama dibuka", (r) => wib(r.pertama)],
    ["Terakhir dibuka", (r) => wib(r.terakhir)],
    ["Nama di RSVP", (r) => r.rsvp_name],
    ["Kehadiran", (r) => (r.attendance ? (r.attendance === "yes" ? "Hadir" : "Tidak hadir") : "")],
    ["Jumlah orang", (r) => (r.attendance === "yes" ? r.pax : "")],
  ],
  event: [
    ["Waktu (WIB)", (r) => wib(r.created_at)],
    ["Penerima link", (r) => r.invited_to],
    ["Param", (r) => r.param],
    ["Jenis", (r) => r.type],
    ["Nama", (r) => r.name],
    ["Nilai", (r) => r.value],
    ["IP", (r) => r.ip],
    ["Session", (r) => r.session_id],
  ],
};

const cell = (v) => {
  const s = v == null ? "" : String(v);
  // Cegah formula injection di Excel (nilai diawali = + - @).
  const safe = /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(request) {
  if (!(await isLoggedIn())) return new Response("Tidak diizinkan", { status: 401 });

  const url = new URL(request.url);
  const type = url.searchParams.get("jenis");
  const columns = COLUMNS[type];
  if (!columns) return new Response("Jenis ekspor tidak dikenal", { status: 400 });

  const f = readFilters(Object.fromEntries(url.searchParams));
  const sql = neon(process.env.DATABASE_URL);
  const rows =
    type === "rsvp"
      ? await fetchRsvp(sql, f, MAX_ROWS)
      : type === "pengunjung"
        ? await fetchVisits(sql, f, MAX_ROWS)
        : type === "klik"
          ? await fetchClicks(sql, f, MAX_ROWS)
          : type === "undangan"
            ? await fetchSent(sql, f)
            : await fetchEvents(sql, f, MAX_ROWS);

  const lines = [columns.map(([h]) => cell(h)).join(",")];
  for (const r of rows) lines.push(columns.map(([, fn]) => cell(fn(r))).join(","));
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });

  // BOM agar Excel membaca UTF-8 (nama/ucapan beremoji atau beraksara Arab tetap benar).
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${type}-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
