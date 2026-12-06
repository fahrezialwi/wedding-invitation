// Halaman admin berpassword (ADMIN_PASSWORD) dengan menu:
// Rangkuman, Ucapan & RSVP, Pengunjung, dan Klik.
// Penerima link (?kepada= / ?to=) di kolom invited_to = jembatan antar tabel visits, clicks, dan rsvp.
import { neon } from "@neondatabase/serverless";
import { login, logout } from "./actions";
import { isLoggedIn } from "./auth";
import s from "./admin.module.css";

export const metadata = {
  title: "Admin · Pengunjung & Ucapan",
  robots: { index: false, follow: false },
};

const LIMIT = 1000;
const CHART_DAYS = 30;
const TABS = [
  ["rangkuman", "Rangkuman"],
  ["ucapan", "Ucapan & RSVP"],
  ["pengunjung", "Pengunjung"],
  ["klik", "Klik"],
];

const WIB = { timeZone: "Asia/Jakarta" };
const waktu = (v) =>
  new Date(v).toLocaleString("id-ID", {
    ...WIB,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }) + " WIB";

// "2026-12-06" -> "6 Des" (tanggal kalender, tanpa geser zona waktu).
const tanggalPendek = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("id-ID", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
};
const tanggalPanjang = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("id-ID", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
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
  const params = await searchParams;
  if (!(await isLoggedIn()))
    return <Login salah={params?.salah === "1"} siap={Boolean(process.env.ADMIN_PASSWORD)} />;

  const tab = TABS.some(([k]) => k === params?.tab) ? params.tab : "rangkuman";
  const sql = neon(process.env.DATABASE_URL);

  let content;
  if (tab === "ucapan") content = <TabUcapan sql={sql} />;
  else if (tab === "pengunjung") content = <TabPengunjung sql={sql} />;
  else if (tab === "klik") content = <TabKlik sql={sql} />;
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
  const [[stat], daily, guests, places, agents, topClicks] = await Promise.all([
    sql`
      SELECT
        (SELECT count(*)::int FROM visits) AS kunjungan,
        (SELECT count(DISTINCT ip)::int FROM visits) AS ip_unik,
        (SELECT count(DISTINCT invited_to)::int FROM visits WHERE invited_to <> '') AS penerima,
        (SELECT count(*)::int FROM visits
          WHERE (created_at AT TIME ZONE 'Asia/Jakarta')::date = (now() AT TIME ZONE 'Asia/Jakarta')::date) AS hari_ini,
        (SELECT count(*)::int FROM rsvp) AS rsvp,
        (SELECT count(*)::int FROM rsvp WHERE attendance = 'yes') AS hadir,
        (SELECT coalesce(sum(pax), 0)::int FROM rsvp WHERE attendance = 'yes') AS orang,
        (SELECT count(*)::int FROM rsvp WHERE attendance = 'no') AS tidak_hadir,
        (SELECT count(*)::int FROM rsvp WHERE message <> '') AS ucapan,
        (SELECT count(*)::int FROM clicks) AS klik`,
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
    // Per penerima link: dibuka berapa kali, klik, dan status RSVP-nya.
    sql`
      SELECT g.invited_to,
             max(g.param) AS param,
             coalesce(v.dibuka, 0) AS dibuka,
             v.pertama, v.terakhir,
             coalesce(c.klik, 0) AS klik,
             r.nama, r.attendance, r.pax
      FROM (
        SELECT invited_to, param FROM visits WHERE invited_to <> ''
        UNION SELECT invited_to, param FROM clicks WHERE invited_to <> ''
        UNION SELECT invited_to, CASE WHEN is_nasution THEN 'kepada' ELSE 'to' END FROM rsvp WHERE invited_to <> ''
      ) g
      LEFT JOIN (
        SELECT invited_to, count(*)::int AS dibuka, min(created_at) AS pertama, max(created_at) AS terakhir
        FROM visits GROUP BY invited_to
      ) v ON v.invited_to = g.invited_to
      LEFT JOIN (SELECT invited_to, count(*)::int AS klik FROM clicks GROUP BY invited_to) c
        ON c.invited_to = g.invited_to
      LEFT JOIN (
        SELECT DISTINCT ON (invited_to) invited_to, name AS nama, attendance, pax
        FROM rsvp ORDER BY invited_to, created_at DESC
      ) r ON r.invited_to = g.invited_to
      GROUP BY g.invited_to, v.dibuka, v.pertama, v.terakhir, c.klik, r.nama, r.attendance, r.pax
      ORDER BY v.terakhir DESC NULLS LAST, g.invited_to`,
    sql`
      SELECT concat_ws(', ', city, region, country) AS tempat, count(*)::int AS jumlah
      FROM visits
      WHERE city IS NOT NULL OR country IS NOT NULL
      GROUP BY 1 ORDER BY jumlah DESC LIMIT 10`,
    sql`SELECT user_agent FROM visits ORDER BY created_at DESC LIMIT 5000`,
    sql`
      SELECT coalesce(nullif(label, ''), element_id) AS tombol, count(*)::int AS klik
      FROM clicks GROUP BY 1 ORDER BY klik DESC LIMIT 8`,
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

  return (
    <>
      <section className={s.stats}>
        <Stat label="Link dibuka" value={stat.kunjungan} />
        <Stat label="Dibuka hari ini" value={stat.hari_ini} />
        <Stat label="IP unik" value={stat.ip_unik} />
        <Stat label="Penerima link" value={stat.penerima} />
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

      <section className={s.section}>
        <h2 className={s.h2}>Per penerima link ({guests.length})</h2>
        <p className={s.note}>
          Digabung dari kunjungan, klik, dan RSVP berdasarkan nama di link (?to= / ?kepada=).
        </p>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Penerima link</th>
                <th>Param</th>
                <th>Dibuka</th>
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
                  <td>{g.dibuka}</td>
                  <td>{g.klik}</td>
                  <td className={s.nowrap}>{g.pertama ? waktu(g.pertama) : "—"}</td>
                  <td className={s.nowrap}>{g.terakhir ? waktu(g.terakhir) : "—"}</td>
                  <td>
                    {g.attendance ? (
                      <>
                        <span className={g.attendance === "yes" ? s.yes : s.no}>
                          {g.attendance === "yes" ? `Hadir · ${g.pax}` : "Tidak hadir"}
                        </span>{" "}
                        <span className={s.muted}>{g.nama}</span>
                      </>
                    ) : (
                      <span className={s.muted}>Belum</span>
                    )}
                  </td>
                </tr>
              ))}
              {!guests.length && <Empty cols={7}>Belum ada data penerima link.</Empty>}
            </tbody>
          </table>
        </div>
      </section>

      <div className={s.grid3}>
        <RankList title="Lokasi teratas" rows={places.map((p) => [p.tempat, p.jumlah])} empty="Belum ada data lokasi." />
        <RankList title="Perangkat teratas" rows={devices} empty="Belum ada kunjungan." />
        <RankList title="Tombol paling sering diklik" rows={topClicks.map((c) => [c.tombol, c.klik])} empty="Belum ada klik." />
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
      <div className={s.chart} role="img" aria-label={`Kunjungan per hari, ${CHART_DAYS} hari terakhir: total ${total}, tertinggi ${max}.`}>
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

function RankList({ title, rows, empty }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className={s.rankCard}>
      <h3 className={s.h3}>{title}</h3>
      {rows.length ? (
        <ol className={s.rank}>
          {rows.map(([name, n]) => (
            <li key={name}>
              <div className={s.rankRow}>
                <span>{name}</span>
                <b>{n}</b>
              </div>
              <div className={s.rankTrack}>
                <div className={s.rankBar} style={{ width: `${(n / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className={s.muted}>{empty}</p>
      )}
    </section>
  );
}

/* ===================== Ucapan & RSVP ===================== */

async function TabUcapan({ sql }) {
  const rsvps = await sql`SELECT * FROM rsvp ORDER BY created_at DESC LIMIT ${LIMIT}`;
  return (
    <section className={s.section}>
      <h2 className={s.h2}>Ucapan &amp; RSVP ({rsvps.length})</h2>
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
              </tr>
            ))}
            {!rsvps.length && <Empty cols={6}>Belum ada RSVP.</Empty>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ===================== Pengunjung ===================== */

async function TabPengunjung({ sql }) {
  const [visits, [{ total }]] = await Promise.all([
    sql`SELECT * FROM visits ORDER BY created_at DESC LIMIT ${LIMIT}`,
    sql`SELECT count(*)::int AS total FROM visits`,
  ]);
  return (
    <section className={s.section}>
      <h2 className={s.h2}>
        Pengunjung ({visits.length}
        {visits.length < total ? ` terbaru dari ${total}` : ""})
      </h2>
      <p className={s.note}>Lokasi adalah perkiraan dari alamat IP, bukan GPS.</p>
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
            {!visits.length && <Empty cols={6}>Belum ada pengunjung.</Empty>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ===================== Klik ===================== */

async function TabKlik({ sql }) {
  const [clicks, summary, [{ total }]] = await Promise.all([
    sql`SELECT * FROM clicks ORDER BY created_at DESC LIMIT ${LIMIT}`,
    sql`
      SELECT
        coalesce(nullif(label, ''), element_id) AS tombol,
        max(element_id) AS element_id,
        max(section) AS section,
        count(*)::int AS klik,
        count(DISTINCT nullif(invited_to, ''))::int AS penerima,
        count(DISTINCT coalesce(nullif(session_id, ''), ip))::int AS sesi
      FROM clicks
      GROUP BY 1
      ORDER BY klik DESC
      LIMIT 100`,
    sql`SELECT count(*)::int AS total FROM clicks`,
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
                  <td>{c.section || "—"}</td>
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
        <h2 className={s.h2}>
          Riwayat klik ({clicks.length}
          {clicks.length < total ? ` terbaru dari ${total}` : ""})
        </h2>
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
                  <td>{c.section || "—"}</td>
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
              {!clicks.length && <Empty cols={7}>Belum ada klik.</Empty>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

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
