// Tab Template Undangan Cetak: undangan fisik per tamu, satu atau banyak sekaligus (halaman /admin/cetak).
// Daftar penerima dari Undangan Terkirim disediakan untuk mengisi cetak banyak tamu.
import PrintGenerator from "@/app/admin/_components/print-generator";
import { fetchSent } from "@/app/admin/_lib/queries";
import { siteUrl } from "@/app/admin/_lib/site-url";

// ?nama= & ?jenis= (dari tombol Cetak di Undangan Terkirim) mengisi nama tamu di awal.
export async function TabCetak({ sql, params = {} }) {
  const [base, rows] = await Promise.all([siteUrl(), fetchSent(sql, { q: "", status: "" })]);
  const sent = rows
    .map((r) => ({ name: String(r.invited_to || "").trim(), kepada: r.param === "kepada" }))
    .filter((r) => r.name)
    .sort((a, b) => a.name.localeCompare(b.name, "id"));
  const nama = typeof params.nama === "string" ? params.nama.trim().slice(0, 100) : "";
  const jenis = params.jenis === "kepada" ? "kepada" : "to";
  return <PrintGenerator base={base} sent={sent} initialName={nama} initialParam={jenis} />;
}
