// Tab Template Undangan WA: pembuat pesan undangan WA.
import WaGenerator from "@/app/admin/_components/wa-generator";
import { siteUrl } from "@/app/admin/_lib/site-url";

export async function TabUndangan() {
  return <WaGenerator base={await siteUrl()} />;
}
