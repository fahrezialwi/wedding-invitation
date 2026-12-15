// Tab Beranda: ringkasan angka, grafik, dan per penerima link.
import { fetchSent, readFilters } from "@/app/admin/_lib/queries";
import {
  SECTIONS,
  angka,
  durasi,
  lokasi,
  pageOf,
  perangkat,
  perOf,
  tanggalPanjang,
  tanggalPendek,
  totalOf,
  waktu,
} from "@/app/admin/_lib/format";
import {
  BarList,
  BrowserCell,
  Empty,
  InfoTip,
  Pager,
  PerangkatCell,
  RsvpCell,
  Stat,
  TamuLink,
  TipPara,
} from "@/app/admin/_components/ui";
import { ExpandRow } from "@/app/admin/_components/expand-row";
import s from "@/app/admin/admin.module.css";

export const CHART_DAYS = 30;

export async function TabRangkuman({ sql, params }) {
  const pageG = pageOf(params, "hal_penerima");
  // Tanggal hari ini (WIB) untuk kotak "Dibuka hari ini".
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Jakarta",
  });
  const [
    [stat],
    daily,
    guests,
    places,
    agents,
    topClicks,
    sections,
    [dur],
    durBuckets,
    media,
    sent,
    [funnel],
    speed,
    hours,
    spread,
  ] = await Promise.all([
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
        SELECT g.k, max(g.label) AS invited_to,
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
    // Undangan via WhatsApp/Instagram/Facebook: dihitung sama persis dengan menu Undangan Terkirim.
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
    // Kunjungan tamu per jam (WIB), untuk memilih waktu kirim pengingat.
    sql`
        SELECT extract(hour FROM created_at AT TIME ZONE 'Asia/Jakarta')::int AS jam, count(*)::int AS jumlah
        FROM visits_asli GROUP BY 1`,
    // Link paling menyebar: jumlah IP berbeda per penerima (link diteruskan ke orang lain / grup).
    sql`
        SELECT nama, ip, count(*) FILTER (WHERE ip > 3) OVER()::int AS lebih3
        FROM (
          SELECT max(invited_to) AS nama, count(DISTINCT ip)::int AS ip
          FROM visits_asli WHERE invited_to <> '' AND ip IS NOT NULL
          GROUP BY lower(trim(invited_to))
        ) x
        ORDER BY ip DESC, nama
        LIMIT 8`,
  ]);
  const ipsOf = await fetchIpBreakdown(
    sql,
    guests.map((g) => g.k),
  );
  stat.terkirim_ig = sent.filter((g) => g.lewat_meta).length;
  stat.terkirim_fb = sent.filter((g) => g.lewat_fb).length;
  stat.terkirim_wa = sent.filter((g) => g.lewat_wa).length;
  // Sama dengan kotak "Belum dibuka" di Undangan Terkirim.
  stat.belum = sent.filter((g) => g.status === "belum").length;

  // Jam ramai: dikelompokkan per 3 jam (WIB), plus satu jam tersibuk.
  const perJam = Array.from({ length: 24 }, (_, h) => hours.find((r) => r.jam === h)?.jumlah || 0);
  const pad = (h) => String(h).padStart(2, "0");
  const hourRows = Array.from({ length: 8 }, (_, i) => [
    `${pad(i * 3)}.00–${pad(i * 3 + 3 === 24 ? 0 : i * 3 + 3)}.00`,
    perJam[i * 3] + perJam[i * 3 + 1] + perJam[i * 3 + 2],
  ]);
  const jamTop = perJam.reduce((best, n, h) => (n > perJam[best] ? h : best), 0);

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
        <Stat label="Undangan via WhatsApp" value={stat.terkirim_wa} href="/admin?tab=undangan-terkirim&status=wa" />
        <Stat label="Undangan via Instagram" value={stat.terkirim_ig} href="/admin?tab=undangan-terkirim&status=ig" />
        <Stat label="Undangan via Facebook" value={stat.terkirim_fb} href="/admin?tab=undangan-terkirim&status=fb" />
        <Stat label="Penerima yang membuka" value={stat.penerima} href="/admin?tab=undangan-terkirim&status=pernah" />
        <Stat label="Belum dibuka" value={stat.belum} href="/admin?tab=undangan-terkirim&status=belum" />
        <Stat
          label="Penerima yang kembali lagi"
          value={stat.kembali}
          href="/admin?tab=undangan-terkirim&status=kembali"
        />
        <Stat
          label="Dibuka hari ini"
          value={stat.hari_ini}
          href={`/admin?tab=pengunjung&dari=${today}&sampai=${today}`}
        />
        <Stat label="Rata-rata lama membaca" value={durasi(dur.rata)} />
        <Stat label="Klik tombol" value={stat.klik} href="/admin?tab=aktivitas-klik" />
        <Stat label="IP unik" value={stat.ip_unik} href="/admin?tab=pengunjung" />
        <Stat label="RSVP & Ucapan" value={stat.rsvp} href="/admin?tab=rsvp-ucapan" />
        <Stat label="Hadir" value={stat.hadir} href="/admin?tab=rsvp-ucapan&status=hadir" />
        <Stat label="Tidak hadir" value={stat.tidak_hadir} href="/admin?tab=rsvp-ucapan&status=tidak" />
      </section>

      <section className={s.section}>
        <h2 className={s.h2}>
          Kunjungan per hari
          <InfoTip>{CHART_DAYS} hari terakhir (WIB), hanya tamu asli. Arahkan kursor ke batang untuk detail.</InfoTip>
        </h2>
        <DailyChart data={daily} />
      </section>

      {/* 12 kartu dalam satu grid: perjalanan tamu -> kapan/menyebar/di mana/perangkat -> interaksi. */}
      <div className={s.grid2}>
        <section className={s.rankCard}>
          <h3 className={s.h3}>
            Dari buka link sampai RSVP
            <InfoTip>
              <TipPara>Per kunjungan (tamu asli). Lihat di tahap mana paling banyak tamu berhenti.</TipPara>
              <TipPara>
                RSVP masuk sejak pelacakan dipasang: {funnel.masuk}. Tombol amplop melayang diketuk di {funnel.fab}{" "}
                kunjungan.
              </TipPara>
            </InfoTip>
          </h3>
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
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>
            Sampai mana tamu menggulir
            <InfoTip>Persentase kunjungan yang melihat tiap section ({sesiTotal} kunjungan tercatat).</InfoTip>
          </h3>
          <BarList
            rows={SECTIONS.map(([id, label]) => [label, sectionMap[id] || 0])}
            total={sesiTotal}
            percent
            empty="Belum ada data section."
          />
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>
            Lama membaca per kunjungan
            <InfoTip>
              Rata-rata {durasi(dur.rata)} · median {durasi(dur.median)} · {dur.n} kunjungan. Hanya menghitung saat
              halaman aktif di layar.
            </InfoTip>
          </h3>
          <BarList rows={bucketRows} empty="Belum ada data lama membaca." />
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>
            Jam paling ramai dibuka
            <InfoTip>
              Jumlah kunjungan tamu per rentang 3 jam (WIB), dari seluruh kunjungan. Kirim pengingat RSVP menjelang jam
              ramai agar pesan dibaca saat tamu sedang membuka HP.
            </InfoTip>
          </h3>
          {perJam[jamTop] > 0 && (
            <p className={s.cardLead}>
              Tersibuk:{" "}
              <b>
                {pad(jamTop)}.00–{pad((jamTop + 1) % 24)}.00
              </b>{" "}
              ({angka(perJam[jamTop])} kunjungan)
            </p>
          )}
          <BarList rows={hourRows} empty="Belum ada kunjungan." />
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>
            Link paling menyebar
            <InfoTip>
              Penerima yang link-nya dibuka dari alamat IP paling banyak. Banyak IP berbeda biasanya berarti link
              diteruskan ke orang lain atau dibagikan ke grup WA, jadi tamu yang datang bisa lebih banyak dari daftar.
              Rinciannya: tombol &ldquo;IP&rdquo; di tabel Per penerima link.
            </InfoTip>
          </h3>
          {spread.length > 0 && (
            <p className={s.cardLead}>
              <b>{angka(spread[0].lebih3)}</b> link dibuka dari lebih dari 3 IP
            </p>
          )}
          <BarList rows={spread.map((g) => [g.nama, g.ip])} empty="Belum ada kunjungan." />
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>Lokasi teratas</h3>
          <BarList rows={places.map((p) => [p.tempat, p.jumlah])} empty="Belum ada data lokasi." />
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>Perangkat teratas</h3>
          <BarList rows={devices} empty="Belum ada kunjungan." />
        </section>
        <SpeedCard speed={speed} />
        <section className={s.rankCard}>
          <h3 className={s.h3}>Tombol paling sering diklik</h3>
          <BarList rows={topClicks.map((c) => [c.tombol, c.klik])} empty="Belum ada klik." />
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>
            Galeri dilihat
            <InfoTip>Jumlah kunjungan yang membuka tiap foto/video di popup galeri.</InfoTip>
          </h3>
          <div className={s.scrollList}>
            <BarList rows={galleryRows} empty="Belum ada yang membuka galeri." />
          </div>
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>
            Video prewedding
            <InfoTip>Jumlah kunjungan yang mencapai tiap tahap.</InfoTip>
          </h3>
          <BarList rows={videoRows} empty="Belum ada yang memutar video." />
        </section>
        <section className={s.rankCard}>
          <h3 className={s.h3}>
            Musik latar
            <InfoTip>Jumlah kunjungan (total kejadian dalam kurung).</InfoTip>
          </h3>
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
        <h2 className={s.h2} id="per-penerima">
          Per penerima link ({angka(totalOf(guests))})
          <InfoTip>
            Digabung dari kunjungan, klik, lama membaca, dan RSVP berdasarkan nama di link (?to= / ?kepada=). Tekan
            tombol &ldquo;IP&rdquo; di kolom Dibuka untuk melihat siapa saja yang membuka link itu (berguna kalau link
            dibagikan ke grup WA).
          </InfoTip>
        </h2>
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
              {guests.map((g) => {
                const ips = ipsOf.get(g.k) || [];
                return (
                  <ExpandRow
                    key={g.k}
                    cols={8}
                    toggleAt={2}
                    toggleLabel={`${ips.length} IP`}
                    toggleTip="Lihat rincian per alamat IP"
                    detail={ips.length > 0 && <IpBreakdown ips={ips} />}
                    cells={[
                      <td key="nama" className={s.strong}>
                        <TamuLink tab="beranda" nama={g.invited_to} />
                      </td>,
                      <td key="param">{g.param || "—"}</td>,
                      <span key="dibuka">
                        {g.dibuka || 0}
                        {g.dibuka > 1 && <span className={s.badge}>kembali</span>}
                      </span>,
                      <td key="durasi" className={s.nowrap}>
                        {durasi(g.durasi)}
                      </td>,
                      <td key="klik">{g.klik || 0}</td>,
                      <td key="pertama" className={s.nowrap}>
                        {g.pertama ? waktu(g.pertama) : "—"}
                      </td>,
                      <td key="terakhir" className={s.nowrap}>
                        {g.terakhir ? waktu(g.terakhir) : "—"}
                      </td>,
                      <td key="rsvp">
                        <RsvpCell attendance={g.attendance} pax={g.pax} nama={g.nama} />
                      </td>,
                    ]}
                  />
                );
              })}
              {!guests.length && <Empty cols={8}>Belum ada data penerima link.</Empty>}
            </tbody>
          </table>
        </div>
        <Pager params={params} name="hal_penerima" page={pageG} total={totalOf(guests)} anchor="per-penerima" />
      </section>
    </>
  );
}

// Rincian per alamat IP untuk penerima di halaman ini (satu IP ≈ satu orang/jaringan).
// Hasil: Map kunci penerima -> daftar IP, urut dari yang pertama membuka.
async function fetchIpBreakdown(sql, keys) {
  if (!keys.length) return new Map();
  const rows = await sql`
    WITH v AS (
      SELECT *, lower(trim(invited_to)) AS k FROM visits_asli
      WHERE lower(trim(invited_to)) = ANY(${keys})
    ),
    dur AS (
      SELECT s.k, s.ip, sum(d.m)::int AS durasi
      FROM (SELECT DISTINCT k, ip, session_id FROM v WHERE session_id <> '') s
      JOIN (
        SELECT session_id, max(value) AS m FROM events_asli
        WHERE type = 'duration' AND session_id <> '' GROUP BY 1
      ) d ON d.session_id = s.session_id
      GROUP BY s.k, s.ip
    )
    SELECT v.k, v.ip, count(*)::int AS dibuka,
           count(DISTINCT nullif(v.session_id, ''))::int AS sesi,
           count(DISTINCT v.user_agent)::int AS perangkat_n,
           min(v.created_at) AS pertama, max(v.created_at) AS terakhir,
           (array_agg(v.user_agent ORDER BY v.created_at DESC))[1] AS user_agent,
           (array_agg(v.os_version ORDER BY v.created_at DESC))[1] AS os_version,
           (array_agg(v.device_model ORDER BY v.created_at DESC))[1] AS device_model,
           (array_agg(v.screen ORDER BY v.created_at DESC))[1] AS screen,
           (array_agg(v.city ORDER BY v.created_at DESC))[1] AS city,
           (array_agg(v.region ORDER BY v.created_at DESC))[1] AS region,
           (array_agg(v.country ORDER BY v.created_at DESC))[1] AS country,
           coalesce(max(dur.durasi), 0)::int AS durasi
    FROM v
    LEFT JOIN dur ON dur.k = v.k AND dur.ip IS NOT DISTINCT FROM v.ip
    GROUP BY v.k, v.ip
    ORDER BY v.k, min(v.created_at)`;
  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.k)) map.set(r.k, []);
    map.get(r.k).push(r);
  }
  return map;
}

function IpBreakdown({ ips }) {
  return (
    <div className={s.detailBox}>
      <h4 className={s.h4}>
        Rincian per alamat IP ({ips.length})
        <InfoTip>
          IP yang sama biasanya satu orang atau satu jaringan (mis. Wi-Fi rumah); IP berbeda kemungkinan orang lain yang
          menerima link terusan.
        </InfoTip>
      </h4>
      <table className={s.table}>
        <thead>
          <tr>
            <th>#</th>
            <th>IP</th>
            <th>Lokasi</th>
            <th>Perangkat</th>
            <th>Browser</th>
            <th>Dibuka</th>
            <th>Lama membaca</th>
            <th>Pertama</th>
            <th>Terakhir</th>
          </tr>
        </thead>
        <tbody>
          {ips.map((v, i) => (
            <tr key={v.ip || i}>
              <td>{i + 1}</td>
              <td className={s.nowrap}>
                {v.ip ? <a href={`/admin?tab=pengunjung&sumber=semua&q=${encodeURIComponent(v.ip)}`}>{v.ip}</a> : "—"}
                {i === 0 && <span className={s.badge}>pertama membuka</span>}
              </td>
              <td>{lokasi(v)}</td>
              <td>
                <PerangkatCell v={v} />
                {v.perangkat_n > 1 && <div className={s.muted}>+{v.perangkat_n - 1} perangkat lain</div>}
              </td>
              <BrowserCell ua={v.user_agent} />
              <td className={s.nowrap}>
                {v.dibuka}×{v.sesi > 0 && v.sesi !== v.dibuka && <span className={s.muted}> ({v.sesi} sesi)</span>}
              </td>
              <td className={s.nowrap}>{durasi(v.durasi)}</td>
              <td className={s.nowrap}>{waktu(v.pertama)}</td>
              <td className={s.nowrap}>{waktu(v.terakhir)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Grafik batang kunjungan per hari: satu seri, batang tipis, tooltip saat hover/fokus.
export function DailyChart({ data }) {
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

// Waktu sampai foto sampul tampil di HP tamu, dan jenis jaringannya.
export function SpeedCard({ speed }) {
  const cover = speed.find((r) => r.name === "sampul");
  const page = speed.find((r) => r.name === "halaman");
  const nets = speed
    .filter((r) => r.name.startsWith("jaringan:"))
    .sort((a, b) => b.n - a.n)
    .map((r) => [r.name.replace("jaringan:", "").toUpperCase(), r.n]);
  const dtk = (v) => `${(Number(v) || 0).toFixed(1).replace(".", ",")} dtk`;
  return (
    <section className={s.rankCard}>
      <h3 className={s.h3}>
        Kecepatan buka undangan
        {cover && (
          <InfoTip>
            <TipPara>
              Foto sampul tampil rata-rata (median) {dtk(cover.median)}; 3 dari 4 tamu ≤ {dtk(cover.p75)}.{" "}
              {page && <> Halaman selesai dimuat: median {dtk(page.median)}.</>} ({cover.n} kunjungan)
            </TipPara>
            {nets.length > 0 && (
              <TipPara>Jaringan (Android/Chrome saja): {nets.map(([k, n]) => `${k} ${n}`).join(" · ")}</TipPara>
            )}
          </InfoTip>
        )}
      </h3>
      {cover ? (
        <>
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
        </>
      ) : (
        <p className={s.muted}>Belum ada data. Mulai tercatat dari kunjungan berikutnya.</p>
      )}
    </section>
  );
}
