// Halaman admin berpassword (ADMIN_PASSWORD) dengan menu:
// Rangkuman, Tamu, Ucapan & RSVP, Pengunjung, dan Klik & Aktivitas.
// Penerima link (?kepada= / ?to=) = jembatan antar tabel guests, visits, clicks, events, dan rsvp.
import { neon } from "@neondatabase/serverless";
import { headers } from "next/headers";
import wedding from "../../config/wedding.json";
import { addGuest, addGuestsBulk, deleteGuest, deleteRsvp, login, logout } from "./actions";
import { isLoggedIn } from "./auth";
import ConfirmButton from "./confirm-button";
import CopyButton from "./copy-button";
import { LIMIT, fetchClicks, fetchEvents, fetchGuests, fetchRsvp, fetchVisits, readFilters } from "./queries";
import s from "./admin.module.css";

export const metadata = {
  title: "Admin · Pengunjung & Ucapan",
  robots: { index: false, follow: false },
};

const CHART_DAYS = 30;
const TABS = [
  ["rangkuman", "Rangkuman"],
  ["tamu", "Tamu"],
  ["ucapan", "Ucapan & RSVP"],
  ["pengunjung", "Pengunjung"],
  ["klik", "Klik & Aktivitas"],
];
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
const STATUS = {
  belum: "Belum dibuka",
  dibuka: "Dibuka, belum RSVP",
  rsvp: "Sudah RSVP",
};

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
const tanggalPanjang = (iso) => calDate(iso, { weekday: "long", day: "numeric", month: "long" });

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

const lokasi = (v) => [v.city, v.region, v.country].filter(Boolean).join(", ") || "—";

// Teks undangan WhatsApp per tamu.
function pesanWhatsApp(nama, link) {
  const tgl = new Date(`${wedding.date}T00:00:00+07:00`).toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return [
    "Assalamu'alaikum Warahmatullahi Wabarakatuh",
    "",
    "Kepada Yth.",
    nama,
    "",
    "Tanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami:",
    "",
    `${wedding.brideFull} & ${wedding.groomFull}`,
    "",
    `${tgl}, ${wedding.akadStart.replace(":", ".")} WIB – selesai`,
    `${wedding.venue}, ${wedding.address}`,
    "",
    "Informasi lengkap acara dan konfirmasi kehadiran:",
    link,
    "",
    "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.",
    "",
    "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
    "",
    `${wedding.bride} & ${wedding.groom}`,
  ].join("\n");
}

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
        <h1 className={s.title}>Admin Undangan</h1>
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
            {salah && <p className={s.error}>Password salah.</p>}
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
    return <Login salah={params.salah === "1"} siap={Boolean(process.env.ADMIN_PASSWORD)} />;

  const tab = TABS.some(([k]) => k === params.tab) ? params.tab : "rangkuman";
  const sql = neon(process.env.DATABASE_URL);
  const f = readFilters(params);

  let content;
  if (tab === "tamu") content = <TabTamu sql={sql} f={f} pesan={params.pesan} />;
  else if (tab === "ucapan") content = <TabUcapan sql={sql} f={f} pesan={params.pesan} />;
  else if (tab === "pengunjung") content = <TabPengunjung sql={sql} f={f} />;
  else if (tab === "klik") content = <TabKlik sql={sql} f={f} />;
  else content = <TabRangkuman sql={sql} />;

  return (
    <div className={s.wrap}>
      <div className={s.page}>
        <header className={s.header}>
          <h1 className={s.title}>Admin Undangan</h1>
          <form action={logout}>
            <button className={s.linkButton}>Keluar</button>
          </form>
        </header>
        <nav className={s.tabs} aria-label="Menu admin">
          {TABS.map(([key, label]) => (
            <a
              key={key}
              href={`/admin?tab=${key}`}
              className={key === tab ? s.tabActive : s.tab}
              aria-current={key === tab ? "page" : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        {content}
      </div>
    </div>
  );
}

/* ===================== Rangkuman ===================== */

async function TabRangkuman({ sql }) {
  const [[stat], daily, guests, places, agents, topClicks, sections, [dur], durBuckets, media] =
    await Promise.all([
      sql`
        SELECT
          (SELECT count(*)::int FROM visits) AS kunjungan,
          (SELECT count(*)::int FROM visits
            WHERE (created_at AT TIME ZONE 'Asia/Jakarta')::date = (now() AT TIME ZONE 'Asia/Jakarta')::date) AS hari_ini,
          (SELECT count(DISTINCT ip)::int FROM visits) AS ip_unik,
          (SELECT count(DISTINCT lower(trim(invited_to)))::int FROM visits WHERE invited_to <> '') AS penerima,
          (SELECT count(*)::int FROM (
             SELECT 1 FROM visits WHERE invited_to <> ''
             GROUP BY lower(trim(invited_to)) HAVING count(*) > 1) x) AS kembali,
          (SELECT count(*)::int FROM guests) AS tamu,
          (SELECT count(*)::int FROM guests g WHERE NOT EXISTS (
             SELECT 1 FROM visits v WHERE lower(trim(v.invited_to)) = lower(trim(g.name)))) AS tamu_belum,
          (SELECT count(*)::int FROM rsvp) AS rsvp,
          (SELECT count(*)::int FROM rsvp WHERE attendance = 'yes') AS hadir,
          (SELECT coalesce(sum(pax), 0)::int FROM rsvp WHERE attendance = 'yes') AS orang,
          (SELECT count(*)::int FROM rsvp WHERE attendance = 'no') AS tidak_hadir,
          (SELECT count(*)::int FROM rsvp WHERE message <> '') AS ucapan,
          (SELECT count(*)::int FROM clicks) AS klik,
          (SELECT count(DISTINCT session_id)::int FROM visits WHERE session_id <> '') AS sesi`,
      // Kunjungan per hari (WIB), termasuk hari tanpa kunjungan.
      sql`
        SELECT to_char(d, 'YYYY-MM-DD') AS hari,
               count(v.id)::int AS kunjungan,
               count(DISTINCT v.ip)::int AS unik
        FROM generate_series(
               (now() AT TIME ZONE 'Asia/Jakarta')::date - ${CHART_DAYS - 1}::int,
               (now() AT TIME ZONE 'Asia/Jakarta')::date,
               interval '1 day') AS d
        LEFT JOIN visits v ON (v.created_at AT TIME ZONE 'Asia/Jakarta')::date = d::date
        GROUP BY d
        ORDER BY d`,
      // Per penerima link (gabungan kunjungan, klik, lama membaca, dan RSVP).
      sql`
        SELECT max(g.label) AS invited_to,
               max(g.param) AS param,
               max(v.dibuka) AS dibuka, max(v.sesi) AS sesi,
               max(v.pertama) AS pertama, max(v.terakhir) AS terakhir,
               max(c.klik) AS klik, max(d.durasi) AS durasi,
               max(r.nama) AS nama, max(r.attendance) AS attendance, max(r.pax) AS pax
        FROM (
          SELECT lower(trim(invited_to)) AS k, invited_to AS label, param FROM visits WHERE invited_to <> ''
          UNION SELECT lower(trim(invited_to)), invited_to, param FROM clicks WHERE invited_to <> ''
          UNION SELECT lower(trim(invited_to)), invited_to,
                       CASE WHEN is_nasution THEN 'kepada' ELSE 'to' END FROM rsvp WHERE invited_to <> ''
        ) g
        LEFT JOIN (
          SELECT lower(trim(invited_to)) AS k, count(*)::int AS dibuka,
                 count(DISTINCT nullif(session_id, ''))::int AS sesi,
                 min(created_at) AS pertama, max(created_at) AS terakhir
          FROM visits GROUP BY 1
        ) v ON v.k = g.k
        LEFT JOIN (SELECT lower(trim(invited_to)) AS k, count(*)::int AS klik FROM clicks GROUP BY 1) c
          ON c.k = g.k
        LEFT JOIN (
          SELECT k, sum(m)::int AS durasi FROM (
            SELECT lower(trim(invited_to)) AS k, session_id, max(value) AS m
            FROM events WHERE type = 'duration' GROUP BY 1, 2
          ) x GROUP BY k
        ) d ON d.k = g.k
        LEFT JOIN (
          SELECT DISTINCT ON (lower(trim(invited_to))) lower(trim(invited_to)) AS k,
                 name AS nama, attendance, pax
          FROM rsvp ORDER BY lower(trim(invited_to)), created_at DESC
        ) r ON r.k = g.k
        GROUP BY g.k
        ORDER BY max(v.terakhir) DESC NULLS LAST, max(g.label)
        LIMIT 300`,
      sql`
        SELECT concat_ws(', ', city, region, country) AS tempat, count(*)::int AS jumlah
        FROM visits
        WHERE city IS NOT NULL OR country IS NOT NULL
        GROUP BY 1 ORDER BY jumlah DESC LIMIT 10`,
      sql`SELECT user_agent FROM visits ORDER BY created_at DESC LIMIT 5000`,
      sql`
        SELECT coalesce(nullif(label, ''), element_id) AS tombol, count(*)::int AS klik
        FROM clicks GROUP BY 1 ORDER BY klik DESC LIMIT 8`,
      sql`
        SELECT name, count(DISTINCT session_id)::int AS sesi
        FROM events WHERE type = 'section' GROUP BY name`,
      // Lama membaca per kunjungan = nilai terbesar yang dikirim di kunjungan itu.
      sql`
        SELECT count(*)::int AS n,
               coalesce(avg(m), 0)::float AS rata,
               coalesce(percentile_cont(0.5) WITHIN GROUP (ORDER BY m), 0)::float AS median
        FROM (SELECT session_id, max(value) AS m FROM events WHERE type = 'duration' GROUP BY 1) x`,
      sql`
        SELECT b AS bucket, count(*)::int AS jumlah FROM (
          SELECT CASE
                   WHEN m < 10 THEN 1 WHEN m < 30 THEN 2 WHEN m < 60 THEN 3
                   WHEN m < 180 THEN 4 ELSE 5 END AS b
          FROM (SELECT session_id, max(value) AS m FROM events WHERE type = 'duration' GROUP BY 1) x
        ) y GROUP BY b ORDER BY b`,
      sql`
        SELECT type, name, count(DISTINCT session_id)::int AS sesi, count(*)::int AS total
        FROM events WHERE type IN ('music', 'video') GROUP BY type, name`,
    ]);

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
  const videoRows = ["mulai", "25%", "50%", "75%", "100%"].map((m) => [
    m === "mulai" ? "Mulai diputar" : `Ditonton ${m}`,
    mediaVal("video", `prewedding:${m}`),
  ]);

  return (
    <>
      <section className={s.stats}>
        <Stat label="Link dibuka" value={stat.kunjungan} />
        <Stat label="Dibuka hari ini" value={stat.hari_ini} />
        <Stat label="IP unik" value={stat.ip_unik} />
        <Stat label="Penerima link" value={stat.penerima} />
        <Stat label="Penerima yang kembali lagi" value={stat.kembali} />
        <Stat label="Tamu terdaftar · belum buka" value={`${stat.tamu} · ${stat.tamu_belum}`} />
        <Stat label="Rata-rata lama membaca" value={durasi(dur.rata)} />
        <Stat label="RSVP masuk" value={stat.rsvp} />
        <Stat label="Hadir" value={`${stat.hadir} (${stat.orang} orang)`} />
        <Stat label="Tidak hadir" value={stat.tidak_hadir} />
        <Stat label="Ucapan" value={stat.ucapan} />
        <Stat label="Klik tombol" value={stat.klik} />
      </section>

      <section className={s.section}>
        <h2 className={s.h2}>Kunjungan per hari</h2>
        <p className={s.note}>{CHART_DAYS} hari terakhir (WIB). Arahkan kursor ke batang untuk detail.</p>
        <DailyChart data={daily} />
      </section>

      <div className={s.grid2}>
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
        <h2 className={s.h2}>Per penerima link ({guests.length})</h2>
        <p className={s.note}>
          Digabung dari kunjungan, klik, lama membaca, dan RSVP berdasarkan nama di link (?to= /
          ?kepada=). Lihat menu Tamu untuk yang belum membuka.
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
                  <td className={s.strong}>{g.invited_to}</td>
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
  const peak = data.reduce((a, d, i) => (d.kunjungan > (data[a]?.kunjungan ?? -1) ? i : a), 0);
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
            {data.map((d, i) => (
              <div key={d.hari} className={s.barSlot} tabIndex={0}>
                <div className={s.bar} style={{ height: `${(d.kunjungan / top) * 100}%` }}>
                  {i === peak && max > 0 && <span className={s.barLabel}>{d.kunjungan}</span>}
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

/* ===================== Tamu ===================== */

async function TabTamu({ sql, f, pesan }) {
  const [guests, base] = await Promise.all([fetchGuests(sql, f), siteUrl()]);
  const all = f.status || f.q ? await fetchGuests(sql, { q: "", status: "" }) : guests;
  const count = (st) => all.filter((g) => g.status === st).length;
  const info =
    pesan === "ditambah"
      ? "Tamu ditambahkan."
      : pesan === "sudah-ada"
        ? "Nama itu sudah ada di daftar."
        : pesan === "dihapus"
          ? "Tamu dihapus."
          : pesan?.startsWith("massal-")
            ? (([, a, b]) => `${a} dari ${b} nama ditambahkan (sisanya sudah ada).`)(pesan.split("-"))
            : "";

  return (
    <>
      <section className={s.stats}>
        <Stat label="Tamu terdaftar" value={all.length} />
        <Stat label={STATUS.belum} value={count("belum")} />
        <Stat label={STATUS.dibuka} value={count("dibuka")} />
        <Stat label={STATUS.rsvp} value={count("rsvp")} />
      </section>

      {info && <p className={s.flash}>{info}</p>}

      <div className={s.grid2}>
        <form action={addGuest} className={s.formCard}>
          <h3 className={s.h3}>Tambah tamu</h3>
          <input name="name" placeholder="Nama di undangan, mis. Keluarga Budi" required maxLength={100} className={s.input} />
          <div className={s.row}>
            <input name="phone" placeholder="No. WhatsApp (opsional)" inputMode="tel" className={s.input} />
            <input name="grp" placeholder="Grup (opsional), mis. Kantor" maxLength={60} className={s.input} />
          </div>
          <ParamSelect />
          <button className={s.button}>Tambah</button>
        </form>
        <form action={addGuestsBulk} className={s.formCard}>
          <h3 className={s.h3}>Tambah banyak sekaligus</h3>
          <textarea
            name="list"
            rows={5}
            required
            className={s.input}
            placeholder={"Satu tamu per baris:\nKeluarga Budi\nAndi Saputra | 0812xxxx | Kantor"}
          />
          <ParamSelect />
          <button className={s.button}>Tambah semua</button>
        </form>
      </div>

      <section className={s.section}>
        <form className={s.filters} action="/admin">
          <input type="hidden" name="tab" value="tamu" />
          <input name="q" defaultValue={f.q} placeholder="Cari nama / grup / nomor" className={`${s.input} ${s.search}`} />
          <select name="status" defaultValue={f.status} className={s.input}>
            <option value="">Semua status</option>
            {Object.entries(STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <button className={s.buttonSmall}>Terapkan</button>
          {(f.q || f.status) && (
            <a href="/admin?tab=tamu" className={s.reset}>
              Reset
            </a>
          )}
          <ExportLink jenis="tamu" f={f} />
        </form>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Tamu</th>
                <th>Status</th>
                <th>Dibuka</th>
                <th>Lama membaca</th>
                <th>RSVP</th>
                <th>Link &amp; pesan</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {guests.map((g) => {
                const link = `${base}/?${g.param}=${encodeURIComponent(g.name)}`;
                const msg = pesanWhatsApp(g.name, link);
                return (
                  <tr key={g.id}>
                    <td>
                      <div className={s.strong}>{g.name}</div>
                      <div className={s.muted}>
                        {[g.param === "kepada" ? "kepada" : "", g.grp, g.phone].filter(Boolean).join(" · ") || "—"}
                      </div>
                    </td>
                    <td>
                      <span className={s[`st_${g.status}`]}>{STATUS[g.status]}</span>
                    </td>
                    <td className={s.nowrap}>
                      {g.dibuka ? (
                        <>
                          {g.dibuka}× {g.dibuka > 1 && <span className={s.badge}>kembali</span>}
                          <div className={s.muted}>{waktu(g.terakhir)}</div>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={s.nowrap}>{durasi(g.durasi)}</td>
                    <td>
                      <RsvpCell attendance={g.attendance} pax={g.pax} nama={g.rsvp_name} />
                    </td>
                    <td>
                      <div className={s.actions}>
                        <CopyButton text={link} label="Salin link" className={s.buttonSmall} />
                        <CopyButton text={msg} label="Salin pesan" className={s.buttonSmall} />
                        <a
                          className={s.buttonSmall}
                          href={`https://wa.me/${g.phone}?text=${encodeURIComponent(msg)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {g.phone ? "Kirim WA" : "WA (pilih kontak)"}
                        </a>
                      </div>
                    </td>
                    <td>
                      <form action={deleteGuest}>
                        <input type="hidden" name="id" value={g.id} />
                        <ConfirmButton
                          className={s.danger}
                          title={`Hapus ${g.name}`}
                          message={`Hapus tamu "${g.name}" dari daftar?`}
                        >
                          Hapus
                        </ConfirmButton>
                      </form>
                    </td>
                  </tr>
                );
              })}
              {!guests.length && (
                <Empty cols={7}>
                  {all.length ? "Tidak ada tamu yang cocok dengan filter." : "Belum ada tamu. Tambahkan lewat formulir di atas."}
                </Empty>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function ParamSelect() {
  return (
    <select name="param" defaultValue="to" className={s.input}>
      <option value="to">Link ?to= (umum)</option>
      <option value="kepada">Link ?kepada= (keluarga Nasution)</option>
    </select>
  );
}

/* ===================== Filter & ekspor ===================== */

function Filters({ tab, f, placeholder, jenis, extraExport }) {
  return (
    <form className={s.filters} action="/admin">
      <input type="hidden" name="tab" value={tab} />
      <input name="q" defaultValue={f.q} placeholder={placeholder} className={`${s.input} ${s.search}`} />
      <label className={s.dateLabel}>
        Dari
        <input type="date" name="dari" defaultValue={f.from || ""} className={s.input} />
      </label>
      <label className={s.dateLabel}>
        Sampai
        <input type="date" name="sampai" defaultValue={f.to || ""} className={s.input} />
      </label>
      <button className={s.buttonSmall}>Terapkan</button>
      {(f.q || f.from || f.to) && (
        <a href={`/admin?tab=${tab}`} className={s.reset}>
          Reset
        </a>
      )}
      <ExportLink jenis={jenis} f={f} />
      {extraExport && <ExportLink jenis={extraExport[0]} f={f} label={extraExport[1]} />}
    </form>
  );
}

function ExportLink({ jenis, f, label = "Unduh CSV" }) {
  const q = new URLSearchParams({ jenis });
  if (f.q) q.set("q", f.q);
  if (f.from) q.set("dari", f.from);
  if (f.to) q.set("sampai", f.to);
  if (f.status) q.set("status", f.status);
  return (
    <a href={`/admin/export?${q}`} className={s.exportLink}>
      ⬇ {label}
    </a>
  );
}

const shownOf = (rows, total) => `${rows.length}${rows.length < total ? ` dari ${total}` : ""}`;

/* ===================== Ucapan & RSVP ===================== */

async function TabUcapan({ sql, f, pesan }) {
  const [rsvps, [{ total }]] = await Promise.all([
    fetchRsvp(sql, f),
    sql`SELECT count(*)::int AS total FROM rsvp`,
  ]);
  const hadir = rsvps.filter((r) => r.attendance === "yes");
  return (
    <section className={s.section}>
      {pesan === "dihapus" && <p className={s.flash}>RSVP dihapus.</p>}
      <Filters tab="ucapan" f={f} placeholder="Cari nama / penerima / isi ucapan" jenis="rsvp" />
      <h2 className={s.h2}>
        Ucapan &amp; RSVP ({shownOf(rsvps, total)}) · hadir {hadir.length} (
        {hadir.reduce((a, r) => a + r.pax, 0)} orang)
      </h2>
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
                <td className={s.nowrap}>{waktu(r.created_at)}</td>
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
                <td>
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
    </section>
  );
}

/* ===================== Pengunjung ===================== */

async function TabPengunjung({ sql, f }) {
  const [visits, [{ total }]] = await Promise.all([
    fetchVisits(sql, f),
    sql`SELECT count(*)::int AS total FROM visits`,
  ]);
  return (
    <section className={s.section}>
      <Filters tab="pengunjung" f={f} placeholder="Cari penerima / kota / IP / perangkat" jenis="pengunjung" />
      <h2 className={s.h2}>Pengunjung ({shownOf(visits, total)})</h2>
      <p className={s.note}>Lokasi adalah perkiraan dari alamat IP, bukan GPS. Bot tidak dicatat.</p>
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
            </tr>
          </thead>
          <tbody>
            {visits.map((v) => (
              <tr key={v.id}>
                <td className={s.nowrap}>{waktu(v.created_at)}</td>
                <td className={s.strong}>{v.invited_to || "—"}</td>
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
                <td title={v.user_agent}>{perangkat(v.user_agent)}</td>
              </tr>
            ))}
            {!visits.length && <Empty cols={6}>Tidak ada pengunjung.</Empty>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ===================== Klik & Aktivitas ===================== */

const EVENT_LABEL = { section: "Melihat section", duration: "Lama membaca", music: "Musik", video: "Video" };
const sectionName = Object.fromEntries(SECTIONS);

async function TabKlik({ sql, f }) {
  const [clicks, events, summary, [{ total }], [{ totalEv }]] = await Promise.all([
    fetchClicks(sql, f),
    fetchEvents(sql, f, 300),
    sql`
      SELECT
        coalesce(nullif(label, ''), element_id) AS tombol,
        max(element_id) AS element_id,
        max(section) AS section,
        count(*)::int AS klik,
        count(DISTINCT nullif(lower(trim(invited_to)), ''))::int AS penerima,
        count(DISTINCT coalesce(nullif(session_id, ''), ip))::int AS sesi
      FROM clicks
      GROUP BY 1
      ORDER BY klik DESC
      LIMIT 100`,
    sql`SELECT count(*)::int AS total FROM clicks`,
    sql`SELECT count(*)::int AS "totalEv" FROM events`,
  ]);
  return (
    <>
      <section className={s.section}>
        <h2 className={s.h2}>Klik per tombol ({summary.length})</h2>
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
      </section>

      <section className={s.section}>
        <Filters
          tab="klik"
          f={f}
          placeholder="Cari penerima / tombol / section"
          jenis="klik"
          extraExport={["event", "Unduh CSV aktivitas"]}
        />
        <h2 className={s.h2}>Riwayat klik ({shownOf(clicks, total)})</h2>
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
      </section>

      <section className={s.section}>
        <h2 className={s.h2}>Riwayat aktivitas ({shownOf(events, totalEv)})</h2>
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
      </section>
    </>
  );
}

/* ===================== Komponen kecil ===================== */

function Stat({ label, value }) {
  return (
    <div className={s.stat}>
      <div className={s.statValue}>{value}</div>
      <div className={s.statLabel}>{label}</div>
    </div>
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
