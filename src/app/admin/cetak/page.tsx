// Undangan versi cetak, hanya untuk admin (dibuka dari tab Template Undangan Cetak).
// Satu tamu: ?to= atau ?kepada= (sama seperti undangan digital; ?kepada= memakai nama orang tua
// mempelai pria versi Nasution). Banyak tamu sekaligus: ?g= berulang (lihat guestsFrom).
// Desain dipilih lewat ?template= (lihat _templates/list.ts).
import { Fragment, type ComponentType, type ReactNode } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isLoggedIn } from "@/app/admin/_lib/auth";
import { config as c, guestFromUrl, type Guest } from "@/lib/invitation/config";
import { MAX_BATCH, type PrintTemplateId, printTemplateId } from "./_templates/list";
import { Template1 } from "./_templates/template-1";
import { Template2 } from "./_templates/template-2";
import { PrintToolbar } from "./print-toolbar";
import "./cetak.css";

export const metadata: Metadata = {
  title: `Undangan Cetak | ${c.hashtag}`,
  robots: { index: false, follow: false },
};

type Template = { Component: ComponentType<{ guest: Guest }>; widthMm: number; hint: ReactNode };

const BOOKLET_HINT = (
  <>
    {"Kertas "}
    <b>{"A4 lanskap"}</b>
    {", margin "}
    <b>{"Tidak ada"}</b>
    {", "}
    <b>{"cetak bolak-balik: balik di sisi pendek"}</b>
    {", centang "}
    <b>{"Grafis latar belakang"}</b>
    {". Lipat dua di garis tengah. Jika sisi dalam terbalik, ganti ke balik di sisi panjang."}
  </>
);

const TEMPLATES: Record<PrintTemplateId, Template> = {
  "1": {
    Component: Template1,
    widthMm: 210,
    hint: (
      <>
        {"Kertas "}
        <b>{"A4"}</b>
        {", margin "}
        <b>{"Tidak ada"}</b>
        {", centang "}
        <b>{"Grafis latar belakang"}</b>
        {"."}
      </>
    ),
  },
  "2": { Component: Template2, widthMm: 297, hint: BOOKLET_HINT },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// Satu tamu: ?to= / ?kepada= (seperti undangan digital). Banyak tamu: ?g= berulang, berurutan;
// awalan "k|" = tamu keluarga Nasution (setara ?kepada=).
function guestsFrom(raw: Awaited<SearchParams>): Guest[] {
  if (raw.g !== undefined) {
    const list = Array.isArray(raw.g) ? raw.g : [raw.g];
    return list
      .map((v) => {
        const nasution = v.startsWith("k|");
        const name = (nasution ? v.slice(2) : v).trim().slice(0, 100);
        return name ? { name, invitedTo: name, nasution } : null;
      })
      .filter((g): g is Guest => g !== null)
      .slice(0, MAX_BATCH);
  }
  const params = new URLSearchParams();
  for (const key of ["to", "kepada"]) {
    const v = raw[key];
    if (v !== undefined) params.set(key, first(v) ?? "");
  }
  return [guestFromUrl(params)];
}

export default async function PrintInvitation({ searchParams }: { searchParams: SearchParams }) {
  if (!(await isLoggedIn())) redirect("/admin");
  const raw = await searchParams;
  const guests = guestsFrom(raw);
  const { Component, widthMm, hint } = TEMPLATES[printTemplateId(first(raw.template))];

  return (
    <main className="print-root flex min-h-svh flex-col items-center py-8">
      <PrintToolbar widthMm={widthMm} hint={hint} />
      {guests.map((guest, i) => (
        <Fragment key={i}>
          {guests.length > 1 && (
            <p className="no-print m-0 mt-8 mb-1 font-body text-[13px] font-semibold text-[#304c35]">
              {`Tamu ${i + 1} dari ${guests.length}: ${guest.invitedTo}`}
            </p>
          )}
          <Component guest={guest} />
        </Fragment>
      ))}
    </main>
  );
}
