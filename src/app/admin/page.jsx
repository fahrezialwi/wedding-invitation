// Halaman admin: daftar pengunjung link dan daftar RSVP/ucapan. Dilindungi password (ADMIN_PASSWORD).
import { neon } from "@neondatabase/serverless";
import { login, logout } from "./actions";
import { isLoggedIn } from "./auth";
import s from "./admin.module.css";

export const metadata = {
  title: "Admin · Pengunjung & Ucapan",
  robots: { index: false, follow: false },
};

const LIMIT = 1000;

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

  const sql = neon(process.env.DATABASE_URL);
  const [visits, rsvps, [stat]] = await Promise.all([
    sql`SELECT * FROM visits ORDER BY created_at DESC LIMIT ${LIMIT}`,
    sql`SELECT * FROM rsvp ORDER BY created_at DESC LIMIT ${LIMIT}`,
    sql`
      SELECT
        (SELECT count(*)::int FROM visits) AS kunjungan,
        (SELECT count(DISTINCT ip)::int FROM visits) AS ip_unik,
        (SELECT count(DISTINCT invited_to)::int FROM visits WHERE invited_to <> '') AS penerima,
        (SELECT count(*)::int FROM rsvp) AS rsvp,
        (SELECT count(*)::int FROM rsvp WHERE attendance = 'yes') AS hadir,
        (SELECT coalesce(sum(pax), 0)::int FROM rsvp WHERE attendance = 'yes') AS orang,
        (SELECT count(*)::int FROM rsvp WHERE attendance = 'no') AS tidak_hadir,
        (SELECT count(*)::int FROM rsvp WHERE message <> '') AS ucapan`,
  ]);

  return (
    <div className={s.wrap}>
      <div className={s.page}>
        <header className={s.header}>
          <h1 className={s.title}>Admin Undangan</h1>
          <nav className={s.nav}>
            <a href="#ucapan">Ucapan &amp; RSVP</a>
            <a href="#pengunjung">Pengunjung</a>
            <form action={logout}>
              <button className={s.linkButton}>Keluar</button>
            </form>
          </nav>
        </header>

        <section className={s.stats}>
          <Stat label="Link dibuka" value={stat.kunjungan} />
          <Stat label="IP unik" value={stat.ip_unik} />
          <Stat label="Penerima link" value={stat.penerima} />
          <Stat label="RSVP masuk" value={stat.rsvp} />
          <Stat label="Hadir" value={`${stat.hadir} (${stat.orang} orang)`} />
          <Stat label="Tidak hadir" value={stat.tidak_hadir} />
          <Stat label="Ucapan" value={stat.ucapan} />
        </section>

        <section id="ucapan" className={s.section}>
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
                {!rsvps.length && (
                  <tr>
                    <td colSpan={6} className={s.empty}>
                      Belum ada RSVP.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section id="pengunjung" className={s.section}>
          <h2 className={s.h2}>
            Pengunjung ({visits.length}
            {visits.length === LIMIT ? ` terbaru dari ${stat.kunjungan}` : ""})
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
                {!visits.length && (
                  <tr>
                    <td colSpan={6} className={s.empty}>
                      Belum ada pengunjung.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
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
