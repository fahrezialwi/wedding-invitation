// Tab Aktivitas Klik.
import { fetchClicks, fetchEvents } from "@/app/admin/_lib/queries";
import { EVENT_LABEL, angka, durasi, pageOf, perOf, sectionName, totalOf, waktu } from "@/app/admin/_lib/format";
import { Empty, Filters, InfoTip, Pager } from "@/app/admin/_components/ui";
import s from "@/app/admin/admin.module.css";

export async function TabKlik({ sql, f, params }) {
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
        <h2 className={s.h2} id="klik-per-tombol">
          Klik per tombol ({angka(totalOf(summary))})
        </h2>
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
        <h2 className={s.h2} id="riwayat-klik">
          Riwayat klik ({angka(total)})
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
        <h2 className={s.h2} id="riwayat-aktivitas">
          Riwayat aktivitas ({angka(totalEv)})<InfoTip>Section yang dilihat, lama membaca, musik, dan progres video.</InfoTip>
        </h2>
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
