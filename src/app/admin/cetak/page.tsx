// Undangan versi cetak, hanya untuk admin (dibuka dari tab Template Undangan Cetak). Nama tamu dari ?to= atau ?kepada= (sama seperti undangan digital;
// ?kepada= memakai nama orang tua mempelai pria versi Nasution).
// Desain dipilih lewat ?template= (lihat _templates/list.ts).
import type { ComponentType, ReactNode } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isLoggedIn } from "@/app/admin/_lib/auth";
import { config as c, guestFromUrl, type Guest } from "@/lib/invitation/config";
import { type PrintTemplateId, printTemplateId } from "./_templates/list";
import { Template1 } from "./_templates/template-1";
import { Template2 } from "./_templates/template-2";
import { PrintToolbar } from "./print-toolbar";
import "./cetak.css";

export const metadata: Metadata = {
  title: `Undangan Cetak | ${c.hashtag}`,
  robots: { index: false, follow: false },
};

type Template = { Component: ComponentType<{ guest: Guest }>; widthMm: number; hint: ReactNode };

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
  "2": {
    Component: Template2,
    widthMm: 297,
    hint: (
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
    ),
  },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function PrintInvitation({ searchParams }: { searchParams: SearchParams }) {
  if (!(await isLoggedIn())) redirect("/admin");
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const key of ["to", "kepada"]) {
    const v = raw[key];
    if (v !== undefined) params.set(key, first(v) ?? "");
  }
  const { Component, widthMm, hint } = TEMPLATES[printTemplateId(first(raw.template))];

  return (
    <main className="print-root flex min-h-svh flex-col items-center py-8">
      <PrintToolbar widthMm={widthMm} hint={hint} />
      <Component guest={guestFromUrl(params)} />
    </main>
  );
}
