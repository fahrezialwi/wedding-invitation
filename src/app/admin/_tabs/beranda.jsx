// Tab Beranda: ringkasan angka, grafik, dan per penerima link.
import { fetchSent, readFilters } from "@/app/admin/_lib/queries";
import { SECTIONS, durasi, pageOf, perOf, perangkat, tanggalPanjang, tanggalPendek, totalOf, waktu } from "@/app/admin/_lib/format";
import { BarList, Empty, Pager, RsvpCell, Stat, TamuLink } from "@/app/admin/_components/ui";
import s from "@/app/admin/admin.module.css";

export const CHART_DAYS = 30;

export async function TabRangkuman({ sql, params }) {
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
        <Stat label="RSVP" value={stat.rsvp} href="/admin?tab=rsvp-ucapan" />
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
