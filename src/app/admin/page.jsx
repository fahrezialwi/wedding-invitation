// Halaman admin berpassword (ADMIN_PASSWORD) dengan menu:
// Beranda, Pengunjung, Undangan Terkirim, RSVP & Ucapan, Aktivitas Klik, dan Template Undangan (generator pesan WA).
// Penerima link (?kepada= / ?to=) = jembatan antar tabel visits, clicks, events, dan rsvp.
import { neon } from "@neondatabase/serverless";
import Link from "next/link";
import { Suspense } from "react";
import { headers } from "next/headers";
import wedding from "../../config/wedding.json";
import { deleteRsvp, hideSent, keepSent, login, logout, mergeSent, restoreSent, updateRsvp } from "./actions";
import { isLoggedIn } from "./auth";
import ConfirmButton from "./confirm-button";
import { PAGE_SIZE, SENT_FILTERS, fetchAliases, fetchAutoHidden, fetchClicks, fetchEvents, fetchRsvp, fetchSent, fetchVisits, readFilters } from "./queries";
import WaGenerator from "./wa-generator";
import AutoFilter from "./auto-filter";
import RefreshButton from "./refresh-button";
import ReminderButton from "./reminder-button";
import SubmitButton from "./submit-button";
import { ModalButton, RouteModal } from "./modal";
import NameCombobox, { NamesProvider } from "./name-combobox";
import { browserInfo, perangkatDetail } from "./device";
import { inviteLink, reminderMessage } from "./wa-template";
import { ContentSkeleton } from "./skeleton";
import s from "./admin.module.css";

export const metadata = {
  title: "Admin · Pengunjung & Ucapan",
  robots: { index: false, follow: false },
};

const CHART_DAYS = 30;
const TABS = [
  ["beranda", "Beranda"],
  ["pengunjung", "Pengunjung"],
  ["undangan-terkirim", "Undangan Terkirim"],
  ["rsvp-ucapan", "RSVP & Ucapan"],
  ["aktivitas-klik", "Aktivitas Klik"],
  ["template-undangan", "Template Undangan"],
];
// Nama tab lama tetap diterima agar tautan/bookmark lama tidak rusak.
const OLD_TABS = {
  rangkuman: "beranda",
  terkirim: "undangan-terkirim",
  ucapan: "rsvp-ucapan",
  klik: "aktivitas-klik",
  undangan: "template-undangan",
};
// Urutan section di halaman undangan (untuk grafik "sampai mana tamu menggulir").
const SECTIONS = [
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

const waktu = (v) =>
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
const calDate = (iso, opt) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("id-ID", { timeZone: "UTC", ...opt });
};
const tanggalPendek = (iso) => calDate(iso, { day: "numeric", month: "short" });
const tanggalPanjang = (iso) => calDate(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

// 75 -> "1 mnt 15 dtk"
const durasi = (sec) => {
  const n = Math.round(Number(sec) || 0);
  if (!n) return "—";
  const m = Math.floor(n / 60);
  return m ? `${m} mnt ${n % 60} dtk` : `${n} dtk`;
};

// Ringkas user agent jadi "Android · WhatsApp" dan sejenisnya.
function perangkat(ua = "") {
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

function PerangkatCell({ v }) {
  const os = perangkat(v.user_agent).split(" · ")[0];
  const detail = perangkatDetail(v);
  return (
    <>
      {os}
      {detail && detail !== os && <div className={s.muted}>{detail}</div>}
    </>
  );
}

function BrowserCell({ ua }) {
  const b = browserInfo(ua || "");
  return (
    <td title={ua}>
      {b.nama}
      {b.versi && <span className={s.muted}> {b.versi}</span>}
      {b.catatan && <div className={s.muted}>{b.catatan}</div>}
    </td>
  );
}

const KIND = { tamu: "Tamu", meta: "Pratinjau IG", wa: "Pratinjau WA", server: "Server" };
// Lewat mana undangan terdeteksi terkirim.
const lewat = (g) =>
  g.wa_perkiraan
    ? "WhatsApp (perkiraan)"
    : [g.lewat_meta && "Instagram", g.lewat_wa && "WhatsApp"].filter(Boolean).join(" & ") || "pemindai link";
const SENT_STATUS = { belum: "Belum dibuka", dibuka: "Sudah dibuka", rsvp: "Sudah RSVP" };
// Pilihan filter tambahan (dari kotak ringkasan) selain status di atas.
Object.assign(SENT_STATUS, {
  pernah: "Pernah dibuka tamu",
  kembali: "Dibuka lebih dari sekali",
  ig: "Undangan via IG",
  wa: "Undangan via WA",
});
const RSVP_STATUS = { hadir: "Hadir", tidak: "Tidak hadir", ucapan: "Ada ucapan" };

const lokasi = (v) => [v.city, v.region, v.country].filter(Boolean).join(", ") || "—";

async function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "dipinangalwi.com";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("127.") || host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function Login({ salah, siap }) {
  return (
    <div className={s.wrap}>
      <form action={login} className={s.login}>
        <h1 className={s.title}>{wedding.hashtag} Admin</h1>
        {siap ? (
          <>
            <label className={s.label} htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              autoFocus
              className={s.input}
            />
            {salah === "1" && <p className={s.error}>Password salah.</p>}
            {salah === "kunci" && (
              <p className={s.error}>Terlalu banyak percobaan. Coba lagi 15 menit lagi.</p>
            )}
            <button className={s.button}>Masuk</button>
          </>
        ) : (
          <p className={s.error}>ADMIN_PASSWORD belum diatur di environment variable.</p>
        )}
      </form>
    </div>
  );
}

export default async function AdminPage({ searchParams }) {
  const params = (await searchParams) || {};
  if (!(await isLoggedIn()))
    return <Login salah={params.salah} siap={Boolean(process.env.ADMIN_PASSWORD)} />;

  const asked = OLD_TABS[params.tab] || params.tab;
  const tab = TABS.some(([k]) => k === asked) ? asked : "beranda";
  const sql = neon(process.env.DATABASE_URL);
  const f = readFilters(params);

  let content;
  if (params.tamu) content = <Perjalanan sql={sql} nama={String(params.tamu)} tab={tab} />;
  else if (tab === "template-undangan") content = <TabUndangan />;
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

/* ===================== Rangkuman ===================== */

async function TabRangkuman({ sql, params }) {
  const pageG = pageOf(params, "hal_penerima");
  // Tanggal hari ini (WIB) untuk kotak "Dibuka hari ini".
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const [[stat], daily, guests, places, agents, topClicks, sections, [dur], durBuckets, media, sent, [funnel], speed] =
    await Promise.all([
      sql`
        SELECT
          (SELECT count(*)::int FROM visits_asli) AS kunjungan,
          (SELECT count(*)::int FROM visits_asli
            WHERE (created_at AT TIME ZONE 'Asia/Jakarta')::date = (now() AT TIME ZONE 'Asia/Jakarta')::date) AS hari_ini,
          (SELECT count(DISTINCT ip)::int FROM visits_asli) AS ip_unik,
          (SELECT count(DISTINCT lower(trim(invited_to)))::int FROM visits_asli WHERE invited_to <> '') AS penerima,
          (SELECT count(*)::int FROM (
             SELECT 1 FROM visits_asli WHERE invited_to <> ''
             GROUP BY lower(trim(invited_to)) HAVING count(*) > 1) x) AS kembali,
          (SELECT count(*)::int FROM rsvp) AS rsvp,
          (SELECT count(*)::int FROM rsvp WHERE attendance = 'yes') AS hadir,
          (SELECT coalesce(sum(pax), 0)::int FROM rsvp WHERE attendance = 'yes') AS orang,
          (SELECT count(*)::int FROM rsvp WHERE attendance = 'no') AS tidak_hadir,
          (SELECT count(*)::int FROM rsvp WHERE trim(message) <> '') AS ucapan,
          (SELECT count(*)::int FROM clicks_asli) AS klik,
          (SELECT count(DISTINCT session_id)::int FROM visits_asli WHERE session_id <> '') AS sesi`,
      // Kunjungan per hari (WIB), termasuk hari tanpa kunjungan.
      sql`
        SELECT to_char(d, 'YYYY-MM-DD') AS hari,
               count(v.id)::int AS kunjungan,
               count(DISTINCT v.ip)::int AS unik
        FROM generate_series(
               (now() AT TIME ZONE 'Asia/Jakarta')::date - ${CHART_DAYS - 1}::int,
               (now() AT TIME ZONE 'Asia/Jakarta')::date,
               interval '1 day') AS d
        LEFT JOIN visits_asli v ON (v.created_at AT TIME ZONE 'Asia/Jakarta')::date = d::date
        GROUP BY d
        ORDER BY d`,
      // Per penerima link (gabungan kunjungan, klik, lama membaca, dan RSVP).
      sql`
        SELECT max(g.label) AS invited_to,
               count(*) OVER()::int AS _total,
               max(g.param) AS param,
               max(v.dibuka) AS dibuka, max(v.sesi) AS sesi,
               max(v.pertama) AS pertama, max(v.terakhir) AS terakhir,
               max(c.klik) AS klik, max(d.durasi) AS durasi,
               max(r.nama) AS nama, max(r.attendance) AS attendance, max(r.pax) AS pax
        FROM (
          SELECT lower(trim(invited_to)) AS k, invited_to AS label, param FROM visits_asli WHERE invited_to <> ''
          UNION SELECT lower(trim(invited_to)), invited_to, param FROM clicks_asli WHERE invited_to <> ''
          UNION SELECT lower(trim(invited_to)), invited_to,
                       CASE WHEN is_nasution THEN 'kepada' ELSE 'to' END FROM rsvp WHERE invited_to <> ''
        ) g
        LEFT JOIN (
          SELECT lower(trim(invited_to)) AS k, count(*)::int AS dibuka,
                 count(DISTINCT nullif(session_id, ''))::int AS sesi,
                 min(created_at) AS pertama, max(created_at) AS terakhir
          FROM visits_asli GROUP BY 1
        ) v ON v.k = g.k
        LEFT JOIN (SELECT lower(trim(invited_to)) AS k, count(*)::int AS klik FROM clicks_asli GROUP BY 1) c
          ON c.k = g.k
        LEFT JOIN (
          SELECT k, sum(m)::int AS durasi FROM (
            SELECT lower(trim(invited_to)) AS k, session_id, max(value) AS m
            FROM events_asli WHERE type = 'duration' GROUP BY 1, 2
          ) x GROUP BY k
        ) d ON d.k = g.k
        LEFT JOIN (
          SELECT DISTINCT ON (lower(trim(invited_to))) lower(trim(invited_to)) AS k,
                 name AS nama, attendance, pax
          FROM rsvp ORDER BY lower(trim(invited_to)), created_at DESC
        ) r ON r.k = g.k
        GROUP BY g.k
        ORDER BY max(v.terakhir) DESC NULLS LAST, max(g.label)
        LIMIT ${perOf(params)} OFFSET ${(pageG - 1) * perOf(params)}`,
      sql`
        SELECT concat_ws(', ', city, region, country) AS tempat, count(*)::int AS jumlah
        FROM visits_asli
        WHERE city IS NOT NULL OR country IS NOT NULL
        GROUP BY 1 ORDER BY jumlah DESC LIMIT 10`,
      sql`SELECT user_agent FROM visits_asli ORDER BY created_at DESC LIMIT 5000`,
      sql`
        SELECT coalesce(nullif(label, ''), element_id) AS tombol, count(*)::int AS klik
        FROM clicks_asli GROUP BY 1 ORDER BY klik DESC LIMIT 8`,
      sql`
        SELECT name, count(DISTINCT session_id)::int AS sesi
        FROM events_asli WHERE type = 'section' GROUP BY name`,
      // Lama membaca per kunjungan = nilai terbesar yang dikirim di kunjungan itu.
      sql`
        SELECT count(*)::int AS n,
               coalesce(avg(m), 0)::float AS rata,
               coalesce(percentile_cont(0.5) WITHIN GROUP (ORDER BY m), 0)::float AS median
        FROM (SELECT session_id, max(value) AS m FROM events_asli WHERE type = 'duration' GROUP BY 1) x`,
      sql`
        SELECT b AS bucket, count(*)::int AS jumlah FROM (
          SELECT CASE
                   WHEN m < 10 THEN 1 WHEN m < 30 THEN 2 WHEN m < 60 THEN 3
                   WHEN m < 180 THEN 4 ELSE 5 END AS b
          FROM (SELECT session_id, max(value) AS m FROM events_asli WHERE type = 'duration' GROUP BY 1) x
        ) y GROUP BY b ORDER BY b`,
      sql`
        SELECT type, name, count(DISTINCT session_id)::int AS sesi, count(*)::int AS total
        FROM events_asli WHERE type IN ('music', 'video', 'galeri') GROUP BY type, name`,
      // Undangan via IG/WA: dihitung sama persis dengan menu Undangan Terkirim.
      fetchSent(sql, readFilters({})),
      // Corong RSVP per kunjungan: buka link -> buka undangan -> sampai RSVP -> tekan Kirim.
      sql`
        SELECT
          (SELECT count(DISTINCT session_id)::int FROM clicks_asli
            WHERE session_id <> '' AND element_id = 'open-invitation') AS buka,
          (SELECT count(DISTINCT session_id)::int FROM events_asli
            WHERE session_id <> '' AND type = 'section' AND name = 'rsvp') AS sampai,
          (SELECT count(DISTINCT session_id)::int FROM clicks_asli
            WHERE session_id <> '' AND element_id = 'rsvp-fab') AS fab,
          (SELECT count(DISTINCT session_id)::int FROM clicks_asli
            WHERE session_id <> '' AND section = 'rsvp'
              AND (element_id = 'rsvp-submit' OR label IN ('Kirim', 'Simpan perubahan'))) AS kirim,
          (SELECT count(*)::int FROM rsvp
            WHERE created_at >= (SELECT min(created_at) FROM visits_asli)) AS masuk`,
      // Kecepatan buka (detik) per kunjungan, dicatat oleh halaman undangan.
      sql`
        SELECT name, count(*)::int AS n,
               percentile_cont(0.5) WITHIN GROUP (ORDER BY value)::float AS median,
               percentile_cont(0.75) WITHIN GROUP (ORDER BY value)::float AS p75,
               count(*) FILTER (WHERE value < 2)::int AS b1,
               count(*) FILTER (WHERE value >= 2 AND value < 4)::int AS b2,
               count(*) FILTER (WHERE value >= 4 AND value < 8)::int AS b3,
               count(*) FILTER (WHERE value >= 8)::int AS b4
        FROM (SELECT DISTINCT ON (session_id, name) name, value FROM events_asli
              WHERE type = 'perf' AND value IS NOT NULL ORDER BY session_id, name, created_at) x
        GROUP BY name`,
    ]);
  stat.terkirim_ig = sent.filter((g) => g.lewat_meta).length;
  stat.terkirim_wa = sent.filter((g) => g.lewat_wa).length;
  // Sama dengan kotak "Belum dibuka" di Undangan Terkirim.
  stat.belum = sent.filter((g) => g.status === "belum").length;

  const devices = Object.entries(
    agents.reduce((acc, { user_agent }) => {
      const k = perangkat(user_agent);
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const sectionMap = Object.fromEntries(sections.map((r) => [r.name, r.sesi]));
  const sesiTotal = Math.max(stat.sesi, ...sections.map((r) => r.sesi), 0);
  const BUCKETS = ["< 10 detik", "10–30 detik", "30 dtk–1 menit", "1–3 menit", "> 3 menit"];
  const bucketRows = BUCKETS.map((label, i) => [label, durBuckets.find((b) => b.bucket === i + 1)?.jumlah || 0]);
  const mediaVal = (type, name, key = "sesi") => media.find((m) => m.type === type && m.name === name)?.[key] || 0;
  // Galeri: video lalu foto sesuai urutan; label "Foto 3", dst.
  const galleryRows = media
    .filter((m) => m.type === "galeri")
    .map((m) => [m.name === "video" ? 0 : Number(m.name.replace("foto-", "")) || 999, m])
    .sort((a, b) => a[0] - b[0])
    .map(([n, m]) => [n === 0 ? "Video prewedding" : `Foto ${n}`, m.sesi]);
  const videoRows = ["mulai", "25%", "50%", "75%", "100%"].map((m) => [
    m === "mulai" ? "Mulai diputar" : `Ditonton ${m}`,
    mediaVal("video", `prewedding:${m}`),
  ]);

  return (
    <>
      <section className={s.stats}>
        {/* Baris 1: undangan & kunjungan. Baris 2: keterlibatan, lalu RSVP. */}
        <Stat label="Kunjungan tamu" value={stat.kunjungan} href="/admin?tab=pengunjung" />
        <Stat label="Undangan via IG" value={stat.terkirim_ig} href="/admin?tab=undangan-terkirim&status=ig" />
        <Stat label="Undangan via WA" value={stat.terkirim_wa} href="/admin?tab=undangan-terkirim&status=wa" />
        <Stat label="Penerima yang membuka" value={stat.penerima} href="/admin?tab=undangan-terkirim&status=pernah" />
        <Stat label="Belum dibuka" value={stat.belum} href="/admin?tab=undangan-terkirim&status=belum" />
        <Stat label="Penerima yang kembali lagi" value={stat.kembali} href="/admin?tab=undangan-terkirim&status=kembali" />
        <Stat label="Dibuka hari ini" value={stat.hari_ini} href={`/admin?tab=pengunjung&dari=${today}&sampai=${today}`} />
        <Stat label="Rata-rata lama membaca" value={durasi(dur.rata)} />
        <Stat label="Klik tombol" value={stat.klik} href="/admin?tab=aktivitas-klik" />
        <Stat label="IP unik" value={stat.ip_unik} href="/admin?tab=pengunjung" />
        <Stat label="RSVP masuk" value={stat.rsvp} href="/admin?tab=rsvp-ucapan" />
        <Stat label="Ucapan" value={stat.ucapan} href="/admin?tab=rsvp-ucapan&status=ucapan" />
        <Stat label="Hadir" value={stat.hadir} href="/admin?tab=rsvp-ucapan&status=hadir" />
        <Stat label="Tidak hadir" value={stat.tidak_hadir} href="/admin?tab=rsvp-ucapan&status=tidak" />
      </section>

      <section className={s.section}>
        <h2 className={s.h2}>Kunjungan per hari</h2>
        <p className={s.note}>
          {CHART_DAYS} hari terakhir (WIB), hanya tamu asli. Arahkan kursor ke batang untuk detail.
        </p>
        <DailyChart data={daily} />
      </section>

      <div className={s.grid2}>
        <section className={s.rankCard}>
          <h3 className={s.h3}>Dari buka link sampai RSVP</h3>
          <p className={s.note}>
            Per kunjungan (tamu asli). Lihat di tahap mana paling banyak tamu berhenti.
          </p>
          <BarList
            rows={[
              ["Membuka link", stat.sesi],
              ["Menekan Buka Undangan", funnel.buka],
              ["Sampai bagian RSVP", funnel.sampai],
              ["Menekan Kirim RSVP", funnel.kirim],
            ]}
            total={stat.sesi}
            percent
            empty="Belum ada data kunjungan."
          />
          <p className={s.note}>
            RSVP masuk sejak pelacakan dipasang: {funnel.masuk}. Tombol amplop melayang diketuk di{" "}
            {funnel.fab} kunjungan.
          </p>
        </section>
        <SpeedCard speed={speed} />
        <section className={s.rankCard}>
          <h3 className={s.h3}>Sampai mana tamu menggulir</h3>
          <p className={s.note}>
            Persentase kunjungan yang melihat tiap section ({sesiTotal} kunjungan tercatat).
          </p>
          <BarList
            rows={SECTIONS.map(([id, label]) => [label, sectionMap[id] || 0])}
            total={sesiTotal}
            percent
            empty="Belum ada data section."
          />
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>Lama membaca per kunjungan</h3>
          <p className={s.note}>
            Rata-rata {durasi(dur.rata)} · median {durasi(dur.median)} · {dur.n} kunjungan. Hanya
            menghitung saat halaman aktif di layar.
          </p>
          <BarList rows={bucketRows} empty="Belum ada data lama membaca." />
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>Video prewedding</h3>
          <p className={s.note}>Jumlah kunjungan yang mencapai tiap tahap.</p>
          <BarList rows={videoRows} empty="Belum ada yang memutar video." />
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>Galeri dilihat</h3>
          <p className={s.note}>Jumlah kunjungan yang membuka tiap foto/video di popup galeri.</p>
          <div className={s.scrollList}>
            <BarList rows={galleryRows} empty="Belum ada yang membuka galeri." />
          </div>
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>Musik latar</h3>
          <p className={s.note}>Jumlah kunjungan (total kejadian dalam kurung).</p>
          <BarList
            rows={[
              [`Diputar (${mediaVal("music", "diputar", "total")}×)`, mediaVal("music", "diputar")],
              [`Dijeda (${mediaVal("music", "dijeda", "total")}×)`, mediaVal("music", "dijeda")],
              [`Live streaming diputar`, mediaVal("video", "live:mulai")],
            ]}
            empty="Belum ada data musik."
          />
        </section>
      </div>

      <section className={s.section}>
        <h2 className={s.h2} id="per-penerima">Per penerima link ({totalOf(guests)})</h2>
        <p className={s.note}>
          Digabung dari kunjungan, klik, lama membaca, dan RSVP berdasarkan nama di link (?to= /
          ?kepada=).
        </p>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Penerima link</th>
                <th>Param</th>
                <th>Dibuka</th>
                <th>Lama membaca</th>
                <th>Klik</th>
                <th>Pertama dibuka</th>
                <th>Terakhir dibuka</th>
                <th>RSVP</th>
              </tr>
            </thead>
            <tbody>
              {guests.map((g) => (
                <tr key={g.invited_to}>
                  <td className={s.strong}>
                    <TamuLink tab="beranda" nama={g.invited_to} />
                  </td>
                  <td>{g.param || "—"}</td>
                  <td className={s.nowrap}>
                    {g.dibuka || 0}
                    {g.dibuka > 1 && <span className={s.badge}>kembali</span>}
                  </td>
                  <td className={s.nowrap}>{durasi(g.durasi)}</td>
                  <td>{g.klik || 0}</td>
                  <td className={s.nowrap}>{g.pertama ? waktu(g.pertama) : "—"}</td>
                  <td className={s.nowrap}>{g.terakhir ? waktu(g.terakhir) : "—"}</td>
                  <td>
                    <RsvpCell attendance={g.attendance} pax={g.pax} nama={g.nama} />
                  </td>
                </tr>
              ))}
              {!guests.length && <Empty cols={8}>Belum ada data penerima link.</Empty>}
            </tbody>
          </table>
        </div>
        <Pager params={params} name="hal_penerima" page={pageG} total={totalOf(guests)} anchor="per-penerima" />
      </section>

      <div className={s.grid3}>
        <section className={s.rankCard}>
          <h3 className={s.h3}>Lokasi teratas</h3>
          <BarList rows={places.map((p) => [p.tempat, p.jumlah])} empty="Belum ada data lokasi." />
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>Perangkat teratas</h3>
          <BarList rows={devices} empty="Belum ada kunjungan." />
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>Tombol paling sering diklik</h3>
          <BarList rows={topClicks.map((c) => [c.tombol, c.klik])} empty="Belum ada klik." />
        </section>
      </div>
    </>
  );
}

// Grafik batang kunjungan per hari: satu seri, batang tipis, tooltip saat hover/fokus.
function DailyChart({ data }) {
  const max = Math.max(0, ...data.map((d) => d.kunjungan));
  // Skala sumbu Y dibulatkan ke angka rapi (1/2/5 × 10^n), maksimal ±4 garis.
  const rough = Math.max(1, max) / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((v) => v >= rough);
  const top = Math.max(step, Math.ceil(Math.max(1, max) / step) * step);
  const ticks = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  const total = data.reduce((a, d) => a + d.kunjungan, 0);

  return (
    <div className={s.chartCard}>
      <div
        className={s.chart}
        role="img"
        aria-label={`Kunjungan per hari, ${CHART_DAYS} hari terakhir: total ${total}, tertinggi ${max}.`}
      >
        <div className={s.yAxis} aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} style={{ bottom: `${(t / top) * 100}%` }}>
              {t}
            </span>
          ))}
        </div>
        <div className={s.plot}>
          {ticks.map((t) => (
            <div key={t} className={s.gridline} style={{ bottom: `${(t / top) * 100}%` }} aria-hidden="true" />
          ))}
          <div className={s.bars}>
            {data.map((d) => (
              <div key={d.hari} className={s.barSlot} tabIndex={0}>
                <div className={s.bar} style={{ height: `${(d.kunjungan / top) * 100}%` }}>
                  {d.kunjungan > 0 && <span className={s.barLabel}>{d.kunjungan}</span>}
                </div>
                <div className={s.tooltip} role="tooltip">
                  <b>{tanggalPanjang(d.hari)}</b>
                  <span>{d.kunjungan} kunjungan</span>
                  <span>{d.unik} IP unik</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={s.xAxis} aria-hidden="true">
        {data.map((d, i) => (
          <span key={d.hari}>{i % 5 === 0 || i === data.length - 1 ? tanggalPendek(d.hari) : ""}</span>
        ))}
      </div>
    </div>
  );
}

// Daftar batang horizontal (peringkat / corong). percent = tampilkan persentase dari total.
function BarList({ rows, empty, total, percent }) {
  const max = Math.max(1, total || 0, ...rows.map((r) => r[1]));
  if (!rows.some((r) => r[1])) return <p className={s.muted}>{empty}</p>;
  return (
    <ol className={s.rank}>
      {rows.map(([name, n]) => (
        <li key={name}>
          <div className={s.rankRow}>
            <span>{name}</span>
            <b>
              {n}
              {percent && total ? <span className={s.muted}> · {Math.round((n / total) * 100)}%</span> : null}
            </b>
          </div>
          <div className={s.rankTrack}>
            <div className={s.rankBar} style={{ width: `${(n / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

function RsvpCell({ attendance, pax, nama }) {
  if (!attendance) return <span className={s.muted}>Belum</span>;
  return (
    <>
      <span className={attendance === "yes" ? s.yes : s.no}>
        {attendance === "yes" ? `Hadir · ${pax}` : "Tidak hadir"}
      </span>{" "}
      <span className={s.muted}>{nama}</span>
    </>
  );
}

/* ===================== Undangan WA ===================== */

async function TabUndangan() {
  return <WaGenerator base={await siteUrl()} />;
}

/* ===================== Undangan Terkirim ===================== */

async function TabTerkirim({ sql, f, params }) {
  const page = pageOf(params, "hal");
  const per = perOf(params);
  const base = await siteUrl();
  const [matched, all, aliases, autoHidden] = await Promise.all([
    fetchSent(sql, f),
    f.q || f.status ? fetchSent(sql, { ...f, q: "", status: "" }) : null,
    fetchAliases(sql),
    fetchAutoHidden(sql),
  ]);
  // Dikelompokkan per nama lengkap yang dikira dimaksud (ketikan terpanjang dulu).
  const autoGroups = [
    ...autoHidden.reduce((m, a) => m.set(a.lengkap, [...(m.get(a.lengkap) || []), a]), new Map()),
  ].map(([lengkap, items]) => [lengkap, items.sort((x, y) => y.label.length - x.label.length)]);
  const pool = all || matched;
  // Alamat halaman ini, agar setelah sembunyikan/gabung kembali ke halaman & filter yang sama.
  const here = `/admin?${new URLSearchParams(
    Object.entries(params).filter(([k, v]) => typeof v === "string" && k !== "tamu"),
  )}`;
  const rows = matched.slice((page - 1) * per, page * per);
  const count = (st) => pool.filter((g) => g.status === st).length;
  // Klik kotak = filter status itu (pencarian tetap); klik lagi = lepas filter.
  const sentHref = (st) => {
    const q = new URLSearchParams({ tab: "undangan-terkirim" });
    if (f.q) q.set("q", f.q);
    if (st) q.set("status", st);
    return `/admin?${q}`;
  };
  return (
    <section className={s.section}>
      <section className={s.stats}>
        <Stat label="Penerima link" value={pool.length} href={sentHref("")} active={!f.status} />
        {[
          ["ig", pool.filter((g) => g.lewat_meta).length],
          ["wa", pool.filter((g) => g.lewat_wa).length],
          ["belum", count("belum")],
          ["dibuka", count("dibuka")],
          ["rsvp", count("rsvp")],
        ].map(([k, v]) => (
          <Stat
            key={k}
            label={SENT_STATUS[k]}
            value={v}
            href={sentHref(f.status === k ? "" : k)}
            active={f.status === k}
          />
        ))}
      </section>
      <AutoFilter className={s.filters}>
        <input type="hidden" name="tab" value="undangan-terkirim" />
        <input name="q" defaultValue={f.q} placeholder="Cari nama penerima" className={`${s.input} ${s.search}`} />
        <select name="status" defaultValue={SENT_FILTERS.includes(f.status) ? f.status : ""} className={s.input}>
          <option value="">Semua status</option>
          {Object.entries(SENT_STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        {(f.q || f.status) && (
          <Link href="/admin?tab=undangan-terkirim" className={s.resetButton}>
            ✕ Reset
          </Link>
        )}
        <ExportLink jenis="undangan" f={f} />
      </AutoFilter>
      <h2 className={s.h2} id="tabel">
        Undangan ({matched.length})
      </h2>
      <p className={s.note}>
        Salin pengingat = pesan WA berisi link pribadi penerima (hanya yang belum RSVP). Atur = gabungkan
        nama salah ketik ke nama yang benar, atau sembunyikan dari daftar.
      </p>
      <NamesProvider names={pool.map((g) => g.invited_to)}>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Penerima link</th>
              <th>Dikirim</th>
              <th>Status</th>
              <th>Dibuka tamu</th>
              <th>RSVP</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((g) => (
              <tr key={g.invited_to}>
                <td>
                  <div className={s.strong}>
                    <TamuLink tab="undangan-terkirim" nama={g.invited_to} />
                  </div>
                  <div className={s.muted}>?{g.param || "to"}=</div>
                </td>
                <td className={s.nowrap}>
                  {g.dikirim ? (
                    <>
                      {waktu(g.dikirim)}
                      <div className={s.muted}>via {lewat(g)}</div>
                    </>
                  ) : (
                    <span className={s.muted}>Tidak terdeteksi</span>
                  )}
                </td>
                <td>
                  <span className={s[`st_${g.status}`]}>{SENT_STATUS[g.status]}</span>
                </td>
                <td className={s.nowrap}>
                  {g.dibuka ? (
                    <>
                      {g.dibuka}× {g.dibuka > 1 && <span className={s.badge}>kembali</span>}
                      <div className={s.muted}>terakhir {waktu(g.terakhir)}</div>
                    </>
                  ) : g.attendance ? (
                    // Sudah RSVP tapi tidak ada kunjungan: RSVP masuk sebelum kunjungan mulai dicatat (6 Des 2026).
                    <span className={s.muted}>tidak tercatat (sebelum pencatatan dimulai)</span>
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  <RsvpCell attendance={g.attendance} pax={g.pax} nama={g.rsvp_name} />
                </td>
                <td>
                  <div className={s.aksi}>
                    {g.status !== "rsvp" && (
                      <ReminderButton
                        text={reminderMessage(g.invited_to, inviteLink(base, g.invited_to, g.param))}
                      />
                    )}
                  <ModalButton label="Atur" title={`Atur “${g.invited_to}”`} className={s.buttonSecondary}>
                    <p className={s.modalText}>Gabungkan ke nama yang benar bila ini salah ketik atau orang yang sama.</p>
                    <form action={mergeSent} className={s.tidyRow}>
                      <input type="hidden" name="nama" value={g.invited_to} />
                      <input type="hidden" name="kembali" value={here} />
                      <NameCombobox
                        name="into"
                        required
                        exclude={g.invited_to}
                        placeholder="Gabungkan ke nama…"
                        className={s.input}
                      />
                      <SubmitButton className={s.buttonSmall}>Gabungkan</SubmitButton>
                    </form>
                    <form action={hideSent} className={s.modalFoot}>
                      <input type="hidden" name="nama" value={g.invited_to} />
                      <input type="hidden" name="kembali" value={here} />
                      <SubmitButton className={s.linkDanger}>Sembunyikan dari daftar</SubmitButton>
                    </form>
                  </ModalButton>
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length && <Empty cols={6}>Belum ada undangan yang terdeteksi.</Empty>}
          </tbody>
        </table>
      </div>
      </NamesProvider>
      <Pager params={params} name="hal" page={page} total={matched.length} anchor="tabel" />
      {aliases.length > 0 && (
        <details className={s.tidyList}>
          <summary>Nama yang dirapikan ({aliases.length})</summary>
          <div className={s.tidyScroll}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Dirapikan menjadi</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {aliases.map((a) => (
                  <tr key={a.k}>
                    <td className={s.strong}>{a.label}</td>
                    <td>
                      {a.into_k ? (
                        <>
                          <span className={s.muted}>digabung ke</span> {a.into_label}
                        </>
                      ) : (
                        <span className={s.muted}>disembunyikan</span>
                      )}
                    </td>
                    <td>
                      <form action={restoreSent}>
                        <input type="hidden" name="nama" value={a.label} />
                        <input type="hidden" name="kembali" value={here} />
                        <SubmitButton className={s.linkButton} pendingText="Membatalkan…">
                          Batalkan
                        </SubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {autoHidden.length > 0 && (
        <details className={s.tidyList}>
          <summary>Disembunyikan otomatis: ketikan setengah jadi ({autoHidden.length})</summary>
          <p className={s.note}>
            WhatsApp membuat pratinjau link sambil nama diketik, jadi setiap ketikan ikut tercatat. Nama di
            bawah hanya punya pratinjau WhatsApp, tidak pernah dibuka, tanpa RSVP, dan merupakan awal dari nama
            lain yang dibuat dalam 10 menit yang sama. Klik sebuah nama bila ternyata nama asli, agar tampil lagi di tabel.
          </p>
          <div className={s.tidyScroll}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Nama lengkap</th>
                  <th>Ketikan yang disembunyikan (klik untuk menampilkan lagi)</th>
                </tr>
              </thead>
              <tbody>
                {autoGroups.map(([lengkap, items]) => (
                  <tr key={lengkap}>
                    <td className={s.strong}>{lengkap}</td>
                    <td>
                      <div className={s.chips}>
                        {items.map((a) => (
                          <form key={a.k} action={keepSent}>
                            <input type="hidden" name="nama" value={a.label} />
                            <input type="hidden" name="kembali" value={here} />
                            <SubmitButton className={s.chip} pendingText="…">
                              {a.label}
                            </SubmitButton>
                          </form>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}

/* ===================== Filter & ekspor ===================== */

function Filters({ tab, f, placeholder, jenis, extraExport, sumber, rsvpStatus }) {
  const status = rsvpStatus && RSVP_STATUS[f.status] ? f.status : "";
  return (
    <AutoFilter className={s.filters}>
      <input type="hidden" name="tab" value={tab} />
      <input name="q" defaultValue={f.q} placeholder={placeholder} className={`${s.input} ${s.search}`} />
      {sumber && (
        <select name="sumber" defaultValue={f.sumber} className={s.input}>
          <option value="asli">Tamu asli</option>
          <option value="bot">Pratinjau link & bot</option>
          <option value="semua">Semua</option>
        </select>
      )}
      {rsvpStatus && (
        <select name="status" defaultValue={status} className={s.input}>
          <option value="">Semua RSVP</option>
          {Object.entries(RSVP_STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      )}
      <label className={s.dateLabel}>
        Dari
        <input type="date" name="dari" defaultValue={f.from || ""} className={s.input} />
      </label>
      <label className={s.dateLabel}>
        Sampai
        <input type="date" name="sampai" defaultValue={f.to || ""} className={s.input} />
      </label>
      {(f.q || f.from || f.to || f.sumber !== "asli" || status) && (
        <Link href={`/admin?tab=${tab}`} className={s.resetButton}>
          ✕ Reset
        </Link>
      )}
      <ExportLink jenis={jenis} f={f} />
      {extraExport && <ExportLink jenis={extraExport[0]} f={f} label={extraExport[1]} />}
    </AutoFilter>
  );
}

function ExportLink({ jenis, f, label = "Unduh CSV" }) {
  const q = new URLSearchParams({ jenis });
  if (f.q) q.set("q", f.q);
  if (f.from) q.set("dari", f.from);
  if (f.to) q.set("sampai", f.to);
  if (f.sumber && f.sumber !== "asli") q.set("sumber", f.sumber);
  if (f.status) q.set("status", f.status);
  return (
    <a href={`/admin/export?${q}`} className={s.exportLink}>
      ⬇ {label}
    </a>
  );
}

// Nomor halaman dari query string (mis. ?hal=2), minimal 1.
const pageOf = (params, name) => Math.max(1, Number.parseInt(params?.[name], 10) || 1);
// Jumlah baris per halaman dari ?per= (10/25/50); berlaku untuk semua tabel di menu itu.
const PER_OPTIONS = [10, 25, 50];
const perOf = (params) => {
  const n = Number.parseInt(params?.per, 10);
  return PER_OPTIONS.includes(n) ? n : PAGE_SIZE;
};
// Total baris hasil filter (kolom _total dari count(*) OVER()).
const totalOf = (rows) => rows[0]?._total ?? 0;
// Semua parameter halaman (hal, hal_aktivitas, ...) — direset saat jumlah per halaman diganti.
const isPageParam = (k) => k === "hal" || k.startsWith("hal_");

// Navigasi halaman: tetap membawa filter dan halaman tabel lain di URL.
function Pager({ params, name, page, total, anchor }) {
  const per = perOf(params);
  // Tidak perlu navigasi bila semua data muat dalam pilihan terkecil.
  if (total <= PER_OPTIONS[0]) return null;
  const pages = Math.max(1, Math.ceil(total / per));
  const keep = (skip) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params || {}))
      if (typeof v === "string" && v && k !== "pesan" && !skip(k)) q.set(k, v);
    return q;
  };
  const tail = anchor ? `#${anchor}` : "";
  const href = (n) => {
    const q = keep((k) => k === name);
    if (n > 1) q.set(name, String(n));
    return `/admin?${q}${tail}`;
  };
  const perHref = (n) => {
    const q = keep((k) => k === "per" || isPageParam(k));
    if (n !== PAGE_SIZE) q.set("per", String(n));
    return `/admin?${q}${tail}`;
  };
  // Tampilkan halaman pertama, terakhir, dan dua di sekitar halaman aktif.
  const nums = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pages])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  const from = Math.min(total, (page - 1) * per + 1);
  const to = Math.min(total, page * per);
  return (
    <nav className={s.pager} aria-label="Halaman">
      <div className={s.pagerInfo}>
        <span className={s.muted}>
          {from}–{to} dari {total}
        </span>
        <span className={s.pagerPer}>
          <span className={s.muted}>Tampilkan</span>
          {PER_OPTIONS.map((n) =>
            n === per ? (
              <span key={n} className={s.pagerCurrent} aria-current="true">
                {n}
              </span>
            ) : (
              <a key={n} href={perHref(n)}>
                {n}
              </a>
            ),
          )}
        </span>
      </div>
      {pages > 1 && (
        <div className={s.pagerLinks}>
          {page > 1 ? <a href={href(page - 1)}>‹ Sebelumnya</a> : <span className={s.pagerOff}>‹ Sebelumnya</span>}
          {nums.map((n, i) => (
            <span key={n} className={s.pagerGroup}>
              {i > 0 && n - nums[i - 1] > 1 && <span className={s.muted}>…</span>}
              {n === page ? (
                <span className={s.pagerCurrent} aria-current="page">
                  {n}
                </span>
              ) : (
                <a href={href(n)}>{n}</a>
              )}
            </span>
          ))}
          {page < pages ? <a href={href(page + 1)}>Berikutnya ›</a> : <span className={s.pagerOff}>Berikutnya ›</span>}
        </div>
      )}
    </nav>
  );
}

/* ===================== Ucapan & RSVP ===================== */

async function TabUcapan({ sql, f, pesan, params }) {
  const page = pageOf(params, "hal");
  const editId = Number.parseInt(params.edit, 10) || 0;
  const rsvps = await fetchRsvp(sql, f, perOf(params), (page - 1) * perOf(params));
  const total = totalOf(rsvps);
  const edited = rsvps.filter((r) => r.edit_count > 0).map((r) => r.id);
  const [history, [editing], penerima] = await Promise.all([
    edited.length
      ? sql`SELECT * FROM rsvp_history WHERE rsvp_id = ANY(${edited}) ORDER BY edited_at DESC`
      : [],
    editId ? sql`SELECT * FROM rsvp WHERE id = ${editId}` : [[]],
    sql`SELECT DISTINCT ON (lower(trim(invited_to))) invited_to FROM visits
        WHERE invited_to <> '' ORDER BY lower(trim(invited_to)), created_at`,
  ]);
  const namaPenerima = penerima.map((p) => p.invited_to);
  const historyOf = (id) => history.filter((h) => String(h.rsvp_id) === String(id));
  const totalEdited = rsvps.length ? Number(rsvps[0]._edited || 0) : 0;
  return (
    <section className={s.section}>
      {pesan === "dihapus" && <p className={s.flash}>RSVP dihapus.</p>}
      {pesan === "diubah" && <p className={s.flash}>RSVP disimpan.</p>}
      {editing?.id && (
        <EditRsvp
          r={editing}
          kurang={pesan === "kurang"}
          penerima={namaPenerima}
          closeHref={`/admin?${new URLSearchParams(
            Object.entries(params).filter(([k, v]) => typeof v === "string" && k !== "edit" && k !== "pesan"),
          )}`}
        />
      )}
      <Filters tab="rsvp-ucapan" f={f} placeholder="Cari nama / penerima / isi ucapan" jenis="rsvp" rsvpStatus />
      <h2 className={s.h2}>
        <span id="tabel" />
        RSVP &amp; Ucapan ({total})
      </h2>
      {totalEdited > 0 && (
        <p className={s.note}>
          {totalEdited} RSVP pernah diubah. Tamu bisa mengubah jawabannya dari HP/browser yang sama
          dengan yang dipakai saat mengirim; isi sebelumnya tersimpan di riwayat.
        </p>
      )}
      <NamesProvider names={namaPenerima}>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Nama</th>
              <th>Penerima link</th>
              <th>Kehadiran</th>
              <th>Orang</th>
              <th>Ucapan</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rsvps.map((r) => (
              <tr key={r.id}>
                <td className={s.nowrap}>
                  {waktu(r.created_at)}
                  {r.edit_count > 0 && <EditTrail r={r} items={historyOf(r.id)} />}
                </td>
                <td className={s.strong}>{r.name}</td>
                <td>
                  {r.invited_to || "—"}
                  {r.is_nasution && <span className={s.badge}>kepada</span>}
                </td>
                <td>
                  <span className={r.attendance === "yes" ? s.yes : s.no}>
                    {r.attendance === "yes" ? "Hadir" : "Tidak hadir"}
                  </span>
                </td>
                <td>{r.attendance === "yes" ? r.pax : "—"}</td>
                <td className={s.message}>{r.message || "—"}</td>
                <td className={s.rowActions}>
                  <ModalButton label="Edit" title={`Edit RSVP dari ${r.name}`} className={s.buttonSmall}>
                    <EditForm r={r} />
                  </ModalButton>
                  <form action={deleteRsvp}>
                    <input type="hidden" name="id" value={r.id} />
                    <ConfirmButton
                      className={s.danger}
                      title={`Hapus RSVP ${r.name}`}
                      message={`Hapus RSVP dari "${r.name}"? Ucapannya juga hilang dari undangan.`}
                    >
                      Hapus
                    </ConfirmButton>
                  </form>
                </td>
              </tr>
            ))}
            {!rsvps.length && <Empty cols={7}>Tidak ada RSVP.</Empty>}
          </tbody>
        </table>
      </div>
      </NamesProvider>
      <Pager params={params} name="hal" page={page} total={total} anchor="tabel" />
    </section>
  );
}

// Penanda "Diubah N×" + isi jawaban sebelum setiap perubahan.
function EditTrail({ r, items }) {
  return (
    <details className={s.trail}>
      <summary>
        <span className={s.editedBadge}>Diubah {r.edit_count}×</span>
        {r.updated_at && <span className={s.muted}> {waktu(r.updated_at)}</span>}
      </summary>
      <ol>
        {items.map((h) => (
          <li key={h.id}>
            <div className={s.muted}>
              {waktu(h.edited_at)} · diubah oleh {h.edited_by === "admin" ? "admin" : "tamu"}. Sebelumnya:
            </div>
            <div>
              <b>{h.name}</b> · {h.attendance === "yes" ? `Hadir (${h.pax} orang)` : "Tidak hadir"}
            </div>
            {h.message && <div className={s.trailMsg}>“{h.message}”</div>}
          </li>
        ))}
      </ol>
    </details>
  );
}

// Dibuka lewat alamat ?edit=ID (mis. kembali dari simpan yang gagal karena nama kosong).
function EditRsvp({ r, kurang, penerima, closeHref }) {
  return (
    <RouteModal title={`Edit RSVP dari ${r.name}`} closeHref={closeHref}>
      <EditForm r={r} kurang={kurang} penerima={penerima} />
    </RouteModal>
  );
}

function EditForm({ r, kurang, penerima }) {
  return (
    <form action={updateRsvp} className={`${s.formCard} ${s.modalForm}`}>
      {kurang && <p className={s.muted}>Nama wajib diisi.</p>}
      <input type="hidden" name="id" value={r.id} />
      <label className={s.label}>
        Nama
        <input className={s.input} name="name" defaultValue={r.name} maxLength={100} required />
      </label>
      <label className={s.label}>
        Penerima link (nama di ?to= / ?kepada=)
        <NameCombobox
          className={s.input}
          name="invited_to"
          defaultValue={r.invited_to ?? ""}
          options={penerima}
          placeholder="Kosong bila dari link umum"
        />
        <span className={s.muted}>Isi agar RSVP ini terhitung “Sudah RSVP” di Undangan Terkirim.</span>
      </label>
      <div className={s.row}>
        <label className={s.label}>
          Kehadiran
          <select className={s.input} name="attendance" defaultValue={r.attendance}>
            <option value="yes">Hadir</option>
            <option value="no">Tidak hadir</option>
          </select>
        </label>
        <label className={s.label}>
          Jumlah orang (jika hadir)
          <select className={s.input} name="pax" defaultValue={String(r.pax || 1)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} orang
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={s.label}>
        Ucapan
        <textarea className={s.input} name="message" defaultValue={r.message} maxLength={500} rows={4} />
      </label>
      <div className={s.actions}>
        <SubmitButton className={s.buttonSmall} pendingText="Menyimpan…">
          Simpan perubahan
        </SubmitButton>
        {/* data-close: ditangani modal.jsx, menutup modal tanpa mengirim form. */}
        <button type="button" data-close className={s.reset}>
          Batal
        </button>
      </div>
    </form>
  );
}

/* ===================== Pengunjung ===================== */

async function TabPengunjung({ sql, f, params }) {
  const page = pageOf(params, "hal");
  const visits = await fetchVisits(sql, f, perOf(params), (page - 1) * perOf(params));
  const total = totalOf(visits);
  return (
    <section className={s.section}>
      <Filters tab="pengunjung" f={f} placeholder="Cari penerima / kota / IP / perangkat" jenis="pengunjung" sumber />
      <h2 className={s.h2} id="tabel">Pengunjung ({total})</h2>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Penerima link</th>
              <th>Param</th>
              <th>Lokasi</th>
              <th>IP</th>
              <th>Perangkat</th>
              <th>Browser</th>
              {/* Pada filter "Tamu asli" isinya selalu Tamu, jadi kolom hanya tampil untuk bot/semua. */}
              {f.sumber !== "asli" && <th>Sumber</th>}
            </tr>
          </thead>
          <tbody>
            {visits.map((v) => (
              <tr key={v.id}>
                <td className={s.nowrap}>{waktu(v.created_at)}</td>
                <td className={s.strong}>
                  {v.invited_to ? <TamuLink tab="pengunjung" nama={v.invited_to} /> : "—"}
                </td>
                <td>{v.param || "—"}</td>
                <td>
                  {v.latitude != null && v.longitude != null ? (
                    <a
                      href={`https://www.google.com/maps?q=${v.latitude},${v.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {lokasi(v)}
                    </a>
                  ) : (
                    lokasi(v)
                  )}
                </td>
                <td className={s.mono}>{v.ip || "—"}</td>
                <td title={v.user_agent}>
                  <PerangkatCell v={v} />
                </td>
                <BrowserCell ua={v.user_agent} />
                {f.sumber !== "asli" && (
                  <td>
                    <span className={s[`kind_${v.kind}`]}>{KIND[v.kind]}</span>
                  </td>
                )}
              </tr>
            ))}
            {!visits.length && <Empty cols={f.sumber !== "asli" ? 8 : 7}>Tidak ada pengunjung.</Empty>}
          </tbody>
        </table>
      </div>
      <Pager params={params} name="hal" page={page} total={total} anchor="tabel" />
    </section>
  );
}

/* ===================== Klik & Aktivitas ===================== */

const EVENT_LABEL = { section: "Melihat section", duration: "Lama membaca", music: "Musik", video: "Video" };
const sectionName = Object.fromEntries(SECTIONS);

async function TabKlik({ sql, f, params }) {
  const page = pageOf(params, "hal");
  const pageEv = pageOf(params, "hal_aktivitas");
  const pageBtn = pageOf(params, "hal_tombol");
  const [clicks, events, summary] = await Promise.all([
    fetchClicks(sql, f, perOf(params), (page - 1) * perOf(params)),
    fetchEvents(sql, f, perOf(params), (pageEv - 1) * perOf(params)),
    sql`
      SELECT
        coalesce(nullif(label, ''), element_id) AS tombol,
        max(element_id) AS element_id,
        max(section) AS section,
        count(*)::int AS klik,
        count(DISTINCT nullif(lower(trim(invited_to)), ''))::int AS penerima,
        count(DISTINCT coalesce(nullif(session_id, ''), ip))::int AS sesi,
        count(*) OVER()::int AS _total
      FROM clicks_asli
      GROUP BY 1
      ORDER BY klik DESC, tombol
      LIMIT ${perOf(params)} OFFSET ${(pageBtn - 1) * perOf(params)}`,
  ]);
  const total = totalOf(clicks);
  const totalEv = totalOf(events);
  return (
    <>
      <section className={s.section}>
        <h2 className={s.h2} id="klik-per-tombol">Klik per tombol ({totalOf(summary)})</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Tombol / tautan</th>
                <th>ID elemen</th>
                <th>Section</th>
                <th>Total klik</th>
                <th>Penerima link berbeda</th>
                <th>Kunjungan berbeda</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((c) => (
                <tr key={c.tombol}>
                  <td className={s.strong}>{c.tombol}</td>
                  <td className={s.mono}>{c.element_id || "—"}</td>
                  <td>{sectionName[c.section] || c.section || "—"}</td>
                  <td>{c.klik}</td>
                  <td>{c.penerima}</td>
                  <td>{c.sesi}</td>
                </tr>
              ))}
              {!summary.length && <Empty cols={6}>Belum ada klik.</Empty>}
            </tbody>
          </table>
        </div>
        <Pager params={params} name="hal_tombol" page={pageBtn} total={totalOf(summary)} anchor="klik-per-tombol" />
      </section>

      <section className={s.section}>
        <Filters
          tab="aktivitas-klik"
          f={f}
          placeholder="Cari penerima / tombol / section"
          jenis="klik"
          extraExport={["event", "Unduh CSV aktivitas"]}
        />
        <h2 className={s.h2} id="riwayat-klik">Riwayat klik ({total})</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Penerima link</th>
                <th>Param</th>
                <th>Tombol / tautan</th>
                <th>Section</th>
                <th>Tujuan</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {clicks.map((c) => (
                <tr key={c.id}>
                  <td className={s.nowrap}>{waktu(c.created_at)}</td>
                  <td className={s.strong}>{c.invited_to || "—"}</td>
                  <td>{c.param || "—"}</td>
                  <td title={c.element_id}>{c.label || c.element_id}</td>
                  <td>{sectionName[c.section] || c.section || "—"}</td>
                  <td className={s.href}>
                    {c.href ? (
                      <a href={c.href} target="_blank" rel="noopener noreferrer">
                        {c.href.replace(/^https?:\/\//, "")}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={s.mono}>{c.ip || "—"}</td>
                </tr>
              ))}
              {!clicks.length && <Empty cols={7}>Tidak ada klik.</Empty>}
            </tbody>
          </table>
        </div>
        <Pager params={params} name="hal" page={page} total={total} anchor="riwayat-klik" />
      </section>

      <section className={s.section}>
        <h2 className={s.h2} id="riwayat-aktivitas">Riwayat aktivitas ({totalEv})</h2>
        <p className={s.note}>Section yang dilihat, lama membaca, musik, dan progres video.</p>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Penerima link</th>
                <th>Aktivitas</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td className={s.nowrap}>{waktu(e.created_at)}</td>
                  <td className={s.strong}>{e.invited_to || "—"}</td>
                  <td>{EVENT_LABEL[e.type] || e.type}</td>
                  <td>
                    {e.type === "duration"
                      ? durasi(e.value)
                      : e.type === "section"
                        ? sectionName[e.name] || e.name
                        : e.name.replace(":", " · ")}
                  </td>
                </tr>
              ))}
              {!events.length && <Empty cols={4}>Tidak ada aktivitas.</Empty>}
            </tbody>
          </table>
        </div>
        <Pager params={params} name="hal_aktivitas" page={pageEv} total={totalEv} anchor="riwayat-aktivitas" />
      </section>
    </>
  );
}

/* ===================== Komponen kecil ===================== */

// Kotak ringkasan; bila ada href, kotak bisa diklik untuk membuka data yang terfilter.
function Stat({ label, value, href, active }) {
  const body = (
    <>
      <div className={s.statValue}>{value}</div>
      <div className={s.statLabel}>{label}</div>
    </>
  );
  if (!href) return <div className={s.stat}>{body}</div>;
  return (
    <Link
      href={href}
      className={`${s.stat} ${s.statLink} ${active ? s.statActive : ""}`}
      aria-current={active ? "true" : undefined}
    >
      {body}
    </Link>
  );
}

// Waktu sampai foto sampul tampil di HP tamu, dan jenis jaringannya.
function SpeedCard({ speed }) {
  const cover = speed.find((r) => r.name === "sampul");
  const page = speed.find((r) => r.name === "halaman");
  const nets = speed
    .filter((r) => r.name.startsWith("jaringan:"))
    .sort((a, b) => b.n - a.n)
    .map((r) => [r.name.replace("jaringan:", "").toUpperCase(), r.n]);
  const dtk = (v) => `${(Number(v) || 0).toFixed(1).replace(".", ",")} dtk`;
  return (
    <section className={s.rankCard}>
      <h3 className={s.h3}>Kecepatan buka undangan</h3>
      {cover ? (
        <>
          <p className={s.note}>
            Foto sampul tampil rata-rata (median) {dtk(cover.median)}; 3 dari 4 tamu ≤ {dtk(cover.p75)}.
            {page && <> Halaman selesai dimuat: median {dtk(page.median)}.</>} ({cover.n} kunjungan)
          </p>
          <BarList
            rows={[
              ["< 2 detik", cover.b1],
              ["2–4 detik", cover.b2],
              ["4–8 detik", cover.b3],
              ["≥ 8 detik", cover.b4],
            ]}
            total={cover.n}
            percent
            empty="Belum ada data."
          />
          {nets.length > 0 && (
            <p className={s.note}>Jaringan (Android/Chrome saja): {nets.map(([k, n]) => `${k} ${n}`).join(" · ")}</p>
          )}
        </>
      ) : (
        <p className={s.muted}>Belum ada data. Mulai tercatat dari kunjungan berikutnya.</p>
      )}
    </section>
  );
}

// Nama penerima link -> halaman perjalanan tamu itu.
function TamuLink({ tab, nama }) {
  return (
    <Link href={`/admin?${new URLSearchParams({ tab, tamu: nama })}`} className={s.tamuLink}>
      {nama}
    </Link>
  );
}

/* ===================== Perjalanan per tamu ===================== */

const SECTION_LABEL = Object.fromEntries(SECTIONS);
const jam = (v) =>
  new Date(v).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" });

// Satu langkah di linimasa dari klik/event.
function langkah(item) {
  if (item.src === "klik") {
    const label = item.label || item.element_id || "tombol";
    if (item.element_id === "open-invitation") return { teks: `Menekan ${label}`, penting: true };
    if (item.element_id === "rsvp-submit" || (item.section === "rsvp" && /^(Kirim|Simpan perubahan)$/.test(label)))
      return { teks: `Menekan ${label} RSVP`, penting: true };
    return { teks: `Klik: ${label}` };
  }
  if (item.type === "section")
    return { teks: `Melihat bagian ${SECTION_LABEL[item.name] || item.name}`, penting: item.name === "rsvp" };
  if (item.type === "music") return { teks: `Musik ${item.name}` };
  if (item.type === "galeri")
    return { teks: `Membuka galeri: ${item.name === "video" ? "video prewedding" : item.name.replace("foto-", "foto ")}` };
  if (item.type === "video") {
    const [v, tahap] = item.name.split(":");
    return { teks: `${v === "live" ? "Live streaming" : "Video prewedding"} ${tahap === "mulai" ? "diputar" : `ditonton ${tahap}`}` };
  }
  return { teks: `${item.type}: ${item.name}` };
}

async function Perjalanan({ sql, nama, tab }) {
  const key = nama.trim().toLowerCase();
  // Nama lain yang digabung ke tamu ini (di Undangan Terkirim) ikut ditampilkan.
  const merged = await sql`SELECT k, label FROM sent_alias WHERE into_k = ${key}`;
  const keys = [key, ...merged.map((m) => m.k)];
  const [visits, clicks, events, rsvps] = await Promise.all([
    sql`SELECT * FROM visit_kinds WHERE lower(trim(invited_to)) = ANY(${keys}) ORDER BY created_at`,
    sql`SELECT * FROM clicks WHERE lower(trim(invited_to)) = ANY(${keys}) ORDER BY created_at`,
    sql`SELECT * FROM events WHERE lower(trim(invited_to)) = ANY(${keys}) ORDER BY created_at`,
    sql`
      SELECT r.id, r.name, r.attendance, r.pax, r.message, r.created_at, 'rsvp' AS jenis FROM rsvp r
      WHERE lower(trim(r.invited_to)) = ANY(${keys})
      UNION ALL
      SELECT h.rsvp_id, h.name, h.attendance, h.pax, h.message, h.edited_at, 'ubah' FROM rsvp_history h
      JOIN rsvp r ON r.id = h.rsvp_id
      WHERE lower(trim(r.invited_to)) = ANY(${keys})
      ORDER BY created_at`,
  ]);
  const base = await siteUrl();
  const label = visits.find((v) => v.invited_to.trim().toLowerCase() === key)?.invited_to || nama;
  const param = visits.find((v) => v.param)?.param || "to";
  const tamu = visits.filter((v) => v.kind === "tamu");
  const pratinjau = visits.filter((v) => v.kind !== "tamu");
  const sudahRsvp = rsvps.some((r) => r.jenis === "rsvp");

  // Kelompokkan per kunjungan (session_id). Kunjungan lama tanpa sesi berdiri sendiri.
  const sesi = new Map();
  tamu.forEach((v, i) => sesi.set(v.session_id || `tanpa-${i}`, { v, items: [], durasi: 0 }));
  const masuk = (item) => {
    const g = item.session_id && sesi.get(item.session_id);
    if (!g) return;
    if (item.type === "duration") g.durasi = Math.max(g.durasi, Number(item.value) || 0);
    else g.items.push(item);
  };
  clicks.forEach((c) => masuk({ ...c, src: "klik" }));
  events.forEach((e) => masuk({ ...e, src: "event" }));
  const kunjungan = [...sesi.values()].map((g) => ({
    ...g,
    items: g.items.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
    sampaiRsvp: g.items.some((it) => it.type === "section" && it.name === "rsvp"),
  }));

  // Satu linimasa: kunjungan + RSVP + pratinjau link, urut waktu.
  const linimasa = [
    ...kunjungan.map((k) => ({ t: k.v.created_at, k })),
    ...rsvps.map((r) => ({ t: r.created_at, r })),
    ...pratinjau.map((p) => ({ t: p.created_at, p })),
  ].sort((a, b) => new Date(a.t) - new Date(b.t));
  const totalDurasi = kunjungan.reduce((n, k) => n + k.durasi, 0);
  const kembali = `/admin?tab=${tab}`;

  return (
    <section className={s.section}>
      <Link href={kembali} className={s.resetButton}>
        ← Kembali
      </Link>
      <h2 className={s.h2}>Perjalanan: {label}</h2>
      {merged.length > 0 && (
        <p className={s.note}>Termasuk nama yang digabung: {merged.map((m) => m.label).join(", ")}.</p>
      )}
      <section className={s.stats}>
        <Stat label="Kunjungan" value={tamu.length} />
        <Stat label="Total lama membaca" value={durasi(totalDurasi)} />
        <Stat label="Sampai bagian RSVP" value={`${kunjungan.filter((k) => k.sampaiRsvp).length}×`} />
        <Stat label="RSVP" value={sudahRsvp ? "Sudah" : "Belum"} />
      </section>
      {!sudahRsvp && (
        <p className={s.note}>
          Belum RSVP.{" "}
          <ReminderButton text={reminderMessage(label, inviteLink(base, label, param))} />
        </p>
      )}
      {!linimasa.length && <p className={s.muted}>Belum ada aktivitas untuk nama ini.</p>}
      <ol className={s.timeline}>
        {linimasa.map((e, i) => {
          if (e.p)
            return (
              <li key={`p${i}`} className={s.tlMinor}>
                <span className={s.tlTime}>{waktu(e.t)}</span>
                Pratinjau link dibuat ({KIND[e.p.kind]}) — tanda undangan terkirim
              </li>
            );
          if (e.r)
            return (
              <li key={`r${i}`} className={s.tlRsvp}>
                <span className={s.tlTime}>{waktu(e.t)}</span>
                <b>{e.r.jenis === "rsvp" ? "Mengirim RSVP" : "Jawaban RSVP sebelum diubah"}</b> atas nama {e.r.name} —{" "}
                {e.r.attendance === "yes" ? `hadir (${e.r.pax} orang)` : "tidak hadir"}
                {e.r.message && <div className={s.muted}>“{e.r.message}”</div>}
              </li>
            );
          const { v, items, durasi: lama, sampaiRsvp } = e.k;
          return (
            <li key={`k${i}`} className={s.tlVisit}>
              <div>
                <span className={s.tlTime}>{waktu(e.t)}</span>
                <b>Membuka link</b> · {perangkat(v.user_agent)}
                {perangkatDetail(v) && <> · {perangkatDetail(v)}</>} · {lokasi(v)}
              </div>
              <div className={s.muted}>
                Lama membaca {durasi(lama)}
                {sampaiRsvp ? " · sampai bagian RSVP" : ""}
              </div>
              {items.length > 0 && (
                <ul className={s.tlSteps}>
                  {items.map((it, j) => {
                    const l = langkah(it);
                    return (
                      <li key={j} className={l.penting ? s.tlStrong : undefined}>
                        <span className={s.tlTime}>{jam(it.created_at)}</span>
                        {l.teks}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Empty({ cols, children }) {
  return (
    <tr>
      <td colSpan={cols} className={s.empty}>
        {children}
      </td>
    </tr>
  );
}
