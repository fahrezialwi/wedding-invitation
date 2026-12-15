// Tab Pengunjung.
import { fetchVisits } from "@/app/admin/_lib/queries";
import { KIND, angka, kindOf, lokasi, pageOf, perOf, totalOf, waktu } from "@/app/admin/_lib/format";
import { BrowserCell, Empty, Filters, InfoTip, Pager, PerangkatCell, TamuLink } from "@/app/admin/_components/ui";
import s from "@/app/admin/admin.module.css";

export async function TabPengunjung({ sql, f, params }) {
  const page = pageOf(params, "hal");
  const visits = await fetchVisits(sql, f, perOf(params), (page - 1) * perOf(params));
  const total = totalOf(visits);
  return (
    <section className={s.section}>
      <Filters tab="pengunjung" f={f} placeholder="Cari penerima / kota / IP / perangkat" jenis="pengunjung" sumber />
      <h2 className={s.h2} id="tabel">
        Pengunjung ({angka(total)})
        <InfoTip>
          Lokasi adalah perkiraan dari alamat IP, bukan GPS.
          {f.sumber !== "asli" && (
            <>
              {" "}
              “Pratinjau IG” / “Pratinjau FB” = server Meta membuka link saat dikirim lewat DM Instagram / Facebook;
              “Pratinjau WA” = device pengirim membuat pratinjau saat link ditempel di WhatsApp; “Server” = pembuka dari
              luar Indonesia yang tidak menekan apa pun (biasanya pemindai link). Semuanya bukan tamu. Pembuka yang
              menekan Buka Undangan selalu dihitung tamu.
            </>
          )}
        </InfoTip>
      </h2>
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
                <td className={s.strong}>{v.invited_to ? <TamuLink tab="pengunjung" nama={v.invited_to} /> : "—"}</td>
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
                    <span className={s[`kind_${v.kind}`]}>{KIND[kindOf(v)]}</span>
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
