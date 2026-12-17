// Tab Undangan Terkirim.
import Link from "next/link";
import AutoFilter from "@/app/admin/_components/auto-filter";
import ReminderButton from "@/app/admin/_components/reminder-button";
import SubmitButton from "@/app/admin/_components/submit-button";
import { hideSent, keepSent, mergeSent, nameSender, restoreSent, setSentSender } from "@/app/admin/actions";
import { SENT_FILTERS, fetchAliases, fetchAutoHidden, fetchIpBreakdown, fetchSent } from "@/app/admin/_lib/queries";
import { ExpandRow } from "@/app/admin/_components/expand-row";
import { ModalButton } from "@/app/admin/_components/modal";
import { PrinterIcon, SlidersIcon } from "@/app/admin/_components/action-icons";
import NameCombobox, { NamesProvider } from "@/app/admin/_components/name-combobox";
import { inviteLink, reminderMessage } from "@/app/admin/_lib/wa-template";
import { SENT_STATUS, angka, lewat, lewatCatatan, pageOf, perOf, waktu } from "@/app/admin/_lib/format";
import { siteUrl } from "@/app/admin/_lib/site-url";
import {
  Empty,
  ExportLink,
  InfoTip,
  IpBreakdown,
  Pager,
  RsvpCell,
  Stat,
  TamuLink,
  TipPara,
} from "@/app/admin/_components/ui";
import s from "@/app/admin/admin.module.css";
import Select from "@/components/ui/select";

export async function TabTerkirim({ sql, f, params }) {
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
  const ipsOf = await fetchIpBreakdown(
    sql,
    rows.filter((g) => g.dibuka > 0).map((g) => g.key),
    { mergeAliases: true },
  );
  // Daftar IP pengirim beserta device yang terlihat di tiap IP, untuk diberi nama per pasangan IP + device.
  const senders = [
    ...pool
      .filter((g) => g.hp_pengirim?.ip && !g.hp_pengirim.milik)
      .reduce((m, g) => {
        const h = g.hp_pengirim;
        const cur = m.get(h.ip) || { ...h, jumlah: 0, awal: g.dikirim, akhir: g.dikirim };
        cur.jumlah += 1;
        if (new Date(g.dikirim) < new Date(cur.awal)) cur.awal = g.dikirim;
        if (new Date(g.dikirim) > new Date(cur.akhir)) cur.akhir = g.dikirim;
        return m.set(h.ip, cur);
      }, new Map())
      .values(),
  ].sort((a, b) => b.jumlah - a.jumlah);
  const senderNames = [
    ...new Set(
      [...senders.flatMap((h) => (h.devices || []).map((d) => d.nama)), ...pool.map((g) => g.pengirim_manual)].filter(
        Boolean,
      ),
    ),
  ].sort();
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
          ["wa", pool.filter((g) => g.lewat_wa).length],
          ["ig", pool.filter((g) => g.lewat_meta).length],
          ["fb", pool.filter((g) => g.lewat_fb).length],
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
        <input
          name="q"
          defaultValue={f.q}
          placeholder="Cari nama penerima, pengirim, atau IP pengirim"
          className={`${s.input} ${s.search}`}
        />
        <Select
          name="status"
          defaultValue={SENT_FILTERS.includes(f.status) ? f.status : ""}
          className={s.input}
          aria-label="Status undangan"
          options={[
            { value: "", label: "Semua status" },
            ...Object.entries(SENT_STATUS).map(([k, v]) => ({ value: k, label: v })),
          ]}
        />
        {(f.q || f.status) && (
          <Link href="/admin?tab=undangan-terkirim" className={s.resetButton}>
            ✕ Reset
          </Link>
        )}
        <ExportLink jenis="undangan" f={f} />
      </AutoFilter>
      <h2 className={s.h2} id="tabel">
        Undangan Terkirim ({angka(matched.length)})
        <InfoTip>
          <TipPara>
            Saat link dikirim lewat DM Instagram atau Facebook, server Meta langsung membuka link itu untuk membuat
            pratinjau. Waktu pratinjau itu dipakai sebagai tanda <b>undangan sudah terkirim</b>. Instagram dan Facebook
            dibedakan dari user agent pratinjaunya (Instagram selalu memakai user agent yang sama). Untuk WhatsApp,
            pratinjau dibuat oleh device pengirim saat link ditempel di chat, jadi artinya pesan <b>sudah disiapkan</b>{" "}
            (belum tentu sampai/dibaca; centang WA tidak bisa dilacak). Link yang dibuka pemindai link lain juga
            dihitung terkirim (&ldquo;via pemindai link&rdquo;). Penerima tanpa jejak pratinjau dilihat dari browser
            tamu saat pertama membuka: dibuka di dalam aplikasi Instagram/Facebook berarti dikirim lewat aplikasi itu,
            selain itu WhatsApp; waktunya = saat pertama dibuka tamu.
          </TipPara>
          <TipPara>
            Tombol aksi (arahkan kursor untuk keterangan): lonceng = salin pengingat, pesan WA berisi link pribadi
            penerima (hanya yang belum RSVP); printer = cetak undangan fisik untuk penerima ini; penggeser = atur,
            gabungkan nama salah ketik ke nama yang benar atau sembunyikan dari daftar.
          </TipPara>
        </InfoTip>
      </h2>
      <NamesProvider names={pool.map((g) => g.invited_to)}>
        <datalist id="daftar-pengirim">
          {senderNames.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Penerima link</th>
                <th>
                  Pengirim
                  <InfoTip>
                    Pemilik device yang menempel link di WhatsApp saat undangan dikirim (dari pratinjau WhatsApp); nama
                    diatur per device di tabel Pengirim di bawah. Pratinjau WhatsApp tidak menyebut device-nya, jadi
                    bila tepat satu device dari IP yang sama membuka undangan dalam ±10 menit dari waktu kirim, device
                    itu dianggap pengirimnya; selain itu tampil semua nama di IP itu (mis. &ldquo;Alwi / Mama&rdquo;).
                    Belum diberi nama = IP-nya saja. &ldquo;Tidak tercatat&rdquo; = kiriman Instagram/Facebook, atau
                    pratinjau WhatsApp tidak masuk.
                  </InfoTip>
                </th>
                <th>Dikirim</th>
                <th>Status</th>
                <th>Dibuka tamu</th>
                <th>RSVP</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((g) => {
                const ips = ipsOf.get(g.key) || [];
                return (
                  <ExpandRow
                    key={g.invited_to}
                    cols={7}
                    toggleAt={4}
                    toggleLabel={`${ips.length} IP`}
                    toggleTip="Lihat rincian per alamat IP"
                    toggleFooter={g.dibuka ? <div className={s.muted}>terakhir {waktu(g.terakhir)}</div> : null}
                    detail={ips.length > 0 && <IpBreakdown ips={ips} />}
                    cells={[
                      <td key="nama">
                        <div className={s.strong}>
                          <TamuLink tab="undangan-terkirim" nama={g.invited_to} />
                        </div>
                        <div className={s.muted}>?{g.param || "to"}=</div>
                      </td>,
                      <td key="pengirim" className={s.nowrap}>
                        {g.hp_pengirim ? (
                          <>
                            <div className={s.strong}>
                              {g.hp_pengirim.milik ? (
                                <>
                                  {g.hp_pengirim.milik} <span className={s.muted}>(tamu)</span>
                                </>
                              ) : (
                                g.hp_pengirim.nama.join(" / ") || <span className={s.mono}>{g.hp_pengirim.ip}</span>
                              )}
                            </div>
                            <div className={s.muted}>
                              {[
                                g.hp_pengirim.nama?.length || g.hp_pengirim.milik ? g.hp_pengirim.ip : "",
                                g.hp_pengirim.kota,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </div>
                          </>
                        ) : (
                          <span className={s.muted}>
                            Tidak tercatat
                            <InfoTip>
                              {g.kirim === "ig" || g.kirim === "fb"
                                ? `Dikirim lewat ${g.kirim === "ig" ? "Instagram" : "Facebook"}: pratinjau link dibuat server Meta, bukan oleh HP pengirim, jadi IP pengirim tidak pernah sampai ke situs.`
                                : g.kirim === "wa"
                                  ? "Pratinjau WhatsApp tidak masuk saat link dikirim (pesan terkirim sebelum pratinjau dimuat, atau pratinjau dimatikan/dihapus), jadi pengirimnya tidak tercatat."
                                  : "Link ini hanya dibuka pemindai link, tanpa pratinjau dari HP pengirim."}
                            </InfoTip>
                          </span>
                        )}
                      </td>,
                      <td key="dikirim" className={s.nowrap}>
                        {g.dikirim ? (
                          <>
                            {waktu(g.dikirim)}
                            <div className={s.muted}>via {lewat(g)}</div>
                            {lewatCatatan(g).map((c) => (
                              <div key={c.teks} className={s.muted}>
                                {c.teks}
                                <InfoTip>{c.tip}</InfoTip>
                              </div>
                            ))}
                          </>
                        ) : (
                          <span className={s.muted}>Tidak terdeteksi</span>
                        )}
                      </td>,
                      <td key="status">
                        <span className={s[`st_${g.status}`]}>{SENT_STATUS[g.status]}</span>
                      </td>,
                      <span key="dibuka">
                        {g.dibuka ? (
                          <>
                            {g.dibuka}× {g.dibuka > 1 && <span className={s.badge}>kembali</span>}
                          </>
                        ) : g.attendance ? (
                          // Sudah RSVP tapi tidak ada kunjungan: RSVP masuk sebelum kunjungan mulai dicatat (6 Des 2026).
                          <span className={s.muted}>tidak tercatat (sebelum pencatatan dimulai)</span>
                        ) : (
                          "—"
                        )}
                      </span>,
                      <td key="rsvp">
                        <RsvpCell attendance={g.attendance} pax={g.pax} nama={g.rsvp_name} />
                      </td>,
                      <td key="aksi">
                        <div className={s.aksi}>
                          {g.status !== "rsvp" && (
                            <ReminderButton
                              icon
                              text={reminderMessage(g.invited_to, inviteLink(base, g.invited_to, g.param))}
                            />
                          )}
                          <Link
                            href={`/admin?${new URLSearchParams({ tab: "cetak-undangan", nama: g.invited_to, jenis: g.param === "kepada" ? "kepada" : "to" })}`}
                            className={s.iconButton}
                            data-tip="Cetak undangan fisik"
                            aria-label="Cetak undangan fisik"
                          >
                            <PrinterIcon />
                          </Link>
                          <ModalButton
                            label={<SlidersIcon />}
                            tip="Atur"
                            title={`Atur “${g.invited_to}”`}
                            className={s.iconButton}
                          >
                            <p className={s.modalText}>
                              Tetapkan pengirim khusus untuk undangan ini. Kosongkan lalu Simpan untuk kembali otomatis
                              dari IP.
                            </p>
                            <form action={setSentSender} className={s.tidyRow}>
                              <input type="hidden" name="nama" value={g.invited_to} />
                              <input type="hidden" name="kembali" value={here} />
                              <input
                                name="pengirim"
                                defaultValue={g.pengirim_manual || ""}
                                list="daftar-pengirim"
                                maxLength={40}
                                placeholder={
                                  g.hp_pengirim?.nama?.join(" / ") || g.hp_pengirim?.milik || "Nama pengirim…"
                                }
                                className={s.input}
                              />
                              <SubmitButton className={s.buttonSmall}>Simpan</SubmitButton>
                            </form>
                            <div className={s.modalFoot}>
                              <p className={s.modalText}>
                                Gabungkan ke nama yang benar bila ini salah ketik atau orang yang sama.
                              </p>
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
                            </div>
                            <form action={hideSent} className={s.modalFoot}>
                              <input type="hidden" name="nama" value={g.invited_to} />
                              <input type="hidden" name="kembali" value={here} />
                              <SubmitButton className={s.linkDanger}>Sembunyikan dari daftar</SubmitButton>
                            </form>
                          </ModalButton>
                        </div>
                      </td>,
                    ]}
                  />
                );
              })}
              {!rows.length && <Empty cols={7}>Belum ada undangan yang terdeteksi.</Empty>}
            </tbody>
          </table>
        </div>
      </NamesProvider>
      <Pager params={params} name="hal" page={page} total={matched.length} anchor="tabel" />
      {senders.length > 0 && (
        <details className={s.tidyList}>
          <summary>
            Pengirim ({senders.length} IP)
            <InfoTip>
              Tiap IP tempat undangan dikirim lewat WhatsApp, beserta device yang pernah membuka undangan dari IP itu.
              Beri nama pemilik per device di tiap IP (mis. &ldquo;Alwi&rdquo;, &ldquo;Pipit&rdquo;, &ldquo;Mama&rdquo;)
              lalu Simpan; device yang sama di IP lain diberi nama terpisah. Pratinjau WhatsApp tidak menyebut
              device-nya, jadi bila di satu IP ada beberapa nama, kolom Pengirim menampilkan semuanya (mis. &ldquo;Alwi
              / Pipit&rdquo;). Kosongkan lalu Simpan untuk menghapus nama.
            </InfoTip>
          </summary>
          <div className={s.tidyScroll}>
            <table className={`${s.table} ${s.senderTable}`}>
              <thead>
                <tr>
                  <th>IP</th>
                  <th>Device</th>
                  <th>Nama pengirim</th>
                  <th>Undangan dikirim</th>
                  <th>Periode</th>
                </tr>
              </thead>
              {senders.map((h) => (
                <tbody key={h.ip}>
                  {h.devices.map((d, i) => (
                    <tr key={d.label}>
                      {i === 0 && (
                        <td rowSpan={h.devices.length}>
                          <span className={s.mono}>{h.ip}</span>
                          {h.kota && <div className={s.muted}>{h.kota}</div>}
                        </td>
                      )}
                      <td className={s.nowrap}>
                        {d.label ? (
                          <>
                            {d.label}
                            <div className={s.muted}>dibuka {angka(d.n)}×</div>
                          </>
                        ) : (
                          <span className={s.muted}>
                            Tidak diketahui
                            <InfoTip>
                              Dari IP ini belum pernah ada yang membuka undangan, jadi device-nya tidak terlihat.
                            </InfoTip>
                          </span>
                        )}
                      </td>
                      <td>
                        <form action={nameSender} className={s.senderForm}>
                          <input type="hidden" name="ip" value={h.ip} />
                          <input type="hidden" name="device" value={d.label} />
                          <input type="hidden" name="kembali" value={here} />
                          <input
                            name="nama"
                            defaultValue={d.nama}
                            maxLength={40}
                            placeholder="mis. Alwi"
                            aria-label={`Nama pengirim untuk ${d.label || "device tidak diketahui"} di IP ${h.ip}`}
                            className={s.input}
                          />
                          <SubmitButton className={s.buttonSmall} pendingText="…">
                            Simpan
                          </SubmitButton>
                        </form>
                      </td>
                      {i === 0 && (
                        <>
                          <td rowSpan={h.devices.length}>{angka(h.jumlah)}</td>
                          <td rowSpan={h.devices.length} className={s.nowrap}>
                            {waktu(h.awal)}
                            {waktu(h.awal) !== waktu(h.akhir) && <div className={s.muted}>s.d. {waktu(h.akhir)}</div>}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </details>
      )}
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
          <summary>
            Disembunyikan otomatis: ketikan setengah jadi ({autoHidden.length})
            <InfoTip>
              WhatsApp membuat pratinjau link sambil nama diketik, jadi setiap ketikan ikut tercatat. Nama di bawah
              hanya punya pratinjau WhatsApp, tidak pernah dibuka, tanpa RSVP, dan merupakan awal dari nama lain yang
              dibuat dalam 10 menit yang sama. Klik sebuah nama bila ternyata nama asli, agar tampil lagi di tabel.
            </InfoTip>
          </summary>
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
