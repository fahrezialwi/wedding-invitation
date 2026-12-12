// Tab Template Undangan Cetak: undangan fisik A4 per tamu (halaman /admin/cetak).
import PrintGenerator from "@/app/admin/_components/print-generator";
import { siteUrl } from "@/app/admin/_lib/site-url";

export async function TabCetak() {
  return <PrintGenerator base={await siteUrl()} />;
}
