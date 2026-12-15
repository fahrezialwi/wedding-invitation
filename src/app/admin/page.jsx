// Halaman admin berpassword (ADMIN_PASSWORD) dengan menu:
// Beranda, Pengunjung, Undangan Terkirim, RSVP & Ucapan, Aktivitas Klik, Template Undangan WA (generator pesan WA), dan Template Undangan Cetak (undangan fisik A4).
// Penerima link (?kepada= / ?to=) = jembatan antar tabel visits, clicks, events, dan rsvp.
import { neon } from "@neondatabase/serverless";
import Link from "next/link";
import { Suspense } from "react";
import wedding from "@/config/wedding.json";
import RefreshButton from "@/app/admin/_components/refresh-button";
import { logout } from "@/app/admin/actions";
import { isLoggedIn } from "@/app/admin/_lib/auth";
import { readFilters } from "@/app/admin/_lib/queries";
import { ContentSkeleton } from "@/app/admin/_components/skeleton";
import { OLD_TABS, TABS } from "@/app/admin/_lib/format";
import { Login } from "@/app/admin/_components/login";
import { TabRangkuman } from "@/app/admin/_tabs/beranda";
import { TabUndangan } from "@/app/admin/_tabs/template";
import { TabCetak } from "@/app/admin/_tabs/cetak";
import { TabTerkirim } from "@/app/admin/_tabs/terkirim";
import { TabUcapan } from "@/app/admin/_tabs/rsvp";
import { TabPengunjung } from "@/app/admin/_tabs/pengunjung";
import { TabKlik } from "@/app/admin/_tabs/klik";
import { Perjalanan } from "@/app/admin/_tabs/perjalanan";
import s from "@/app/admin/admin.module.css";

export const metadata = {
  title: "Admin · Pengunjung & Ucapan",
  robots: { index: false, follow: false },
};

export default async function AdminPage({ searchParams }) {
  const params = (await searchParams) || {};
  if (!(await isLoggedIn()))
    return <Login salah={params.salah} siap={Boolean(process.env.ADMIN_PASSWORD)} />;

  const asked = OLD_TABS[params.tab] || params.tab;
  const tab = TABS.some(([k]) => k === asked) ? asked : "beranda";
  const sql = neon(process.env.DATABASE_URL);
  const f = readFilters(params);

  let content;
  if (params.tamu) content = <Perjalanan sql={sql} nama={String(params.tamu)} tab={tab} params={params} />;
  else if (tab === "template-undangan") content = <TabUndangan />;
  else if (tab === "cetak-undangan") content = <TabCetak sql={sql} params={params} />;
  else if (tab === "undangan-terkirim") content = <TabTerkirim sql={sql} f={f} params={params} />;
  else if (tab === "rsvp-ucapan") content = <TabUcapan sql={sql} f={f} pesan={params.pesan} params={params} />;
  else if (tab === "pengunjung") content = <TabPengunjung sql={sql} f={f} params={params} />;
  else if (tab === "aktivitas-klik") content = <TabKlik sql={sql} f={f} params={params} />;
  else content = <TabRangkuman sql={sql} params={params} />;

  return (
    <div className={s.wrap}>
      <div className={s.page}>
        <header className={s.header}>
          <h1 className={s.title}>{wedding.hashtag} Admin</h1>
          <div className={s.headerActions}>
            <RefreshButton />
            <form action={logout}>
              <button className={s.linkButton}>Keluar</button>
            </form>
          </div>
        </header>
        <nav className={s.tabs} aria-label="Menu admin">
          {TABS.map(([key, label]) => (
            <Link
              key={key}
              href={`/admin?tab=${key}`}
              className={key === tab ? s.tabActive : s.tab}
              aria-current={key === tab ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        {/* Menu tetap tampil; isi tab diganti kerangka + putaran selama data dimuat. */}
        <Suspense key={JSON.stringify(params)} fallback={<ContentSkeleton params={params} />}>
          {content}
        </Suspense>
      </div>
    </div>
  );
}
