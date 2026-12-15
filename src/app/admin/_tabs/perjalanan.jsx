// Perjalanan per tamu (dibuka lewat ?tamu=nama).
import Link from "next/link";
import ReminderButton from "@/app/admin/_components/reminder-button";
import AutoFilter from "@/app/admin/_components/auto-filter";
import { browserInfo, modelHp, perangkatDetail } from "@/app/admin/_lib/device";
import { inviteLink, reminderMessage } from "@/app/admin/_lib/wa-template";
import { KIND, SECTION_LABEL, kindOf, TABS, durasi, jam, lokasi, perangkat, waktu } from "@/app/admin/_lib/format";
import { siteUrl } from "@/app/admin/_lib/site-url";
import { InfoTip, Stat, TipPara } from "@/app/admin/_components/ui";
import s from "@/app/admin/admin.module.css";
import Select from "@/components/ui/select";

// Satu langkah di linimasa dari klik/event.
export function langkah(item) {
  if (item.src === "klik") {
    const label = item.label || item.element_id || "tombol";
    if (item.element_id === "open-invitation") return { teks: `Menekan ${label}`, penting: true };
    if (item.element_id === "rsvp-submit" || (item.section === "rsvp" && /^(Kirim|Simpan perubahan)$/.test(label)))
      return { teks: `Menekan ${label} RSVP`, penting: true };
    return { teks: `Klik: ${label}` };
  }
  if (item.type === "section")
    return {
      teks: `Melihat bagian ${SECTION_LABEL[item.name] || item.name}`,
      penting: item.name === "rsvp",
    };
  if (item.type === "music") return { teks: `Musik ${item.name}` };
  if (item.type === "galeri")
    return {
      teks: `Membuka galeri: ${item.name === "video" ? "video prewedding" : item.name.replace("foto-", "foto ")}`,
    };
  if (item.type === "video") {
    const [v, tahap] = item.name.split(":");
    return {
      teks: `${v === "live" ? "Live streaming" : "Video prewedding"} ${tahap === "mulai" ? "diputar" : `ditonton ${tahap}`}`,
    };
  }
  return { teks: `${item.type}: ${item.name}` };
}

export async function Perjalanan({ sql, nama, tab, params = {} }) {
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

  // Nomor IP sesuai urutan pertama kali muncul (IP ke-1 = yang pertama membuka link).
  const ipNo = new Map();
  tamu.forEach((v) => v.ip && !ipNo.has(v.ip) && ipNo.set(v.ip, ipNo.size + 1));

  // Filter kunjungan per IP. Tiap pilihan diberi keterangan lokasi, browser, dan HP
  // (dari kunjungan terakhir IP itu) agar mudah dikenali.
  const pilihIp = String(params.ip || "");
  const aktif = Boolean(pilihIp);
  const opsiIp = [...ipNo.keys()].map((ip) => {
    const dariIp = tamu.filter((v) => v.ip === ip);
    const v = dariIp[dariIp.length - 1];
    const hp = modelHp(v) || perangkat(v.user_agent).split(" · ")[0];
    const ket = [lokasi(v) === "—" ? "" : lokasi(v), browserInfo(v.user_agent || "").nama, hp]
      .filter(Boolean)
      .join(" · ");
    return {
      ip,
      teks: `IP ke-${ipNo.get(ip)} · ${ip}${ket ? ` — ${ket}` : ""} (${dariIp.length}×)`,
    };
  });
  const tampil = aktif ? tamu.filter((v) => v.ip === pilihIp) : tamu;

  // Kelompokkan per kunjungan (session_id). Kunjungan lama tanpa sesi berdiri sendiri.
  const sesi = new Map();
  tampil.forEach((v, i) => sesi.set(v.session_id || `tanpa-${i}`, { v, items: [], durasi: 0 }));
  const masuk = (item) => {
    const g = item.session_id && sesi.get(item.session_id);
    if (!g) return;
    // Data kecepatan muat (perf) hanya untuk statistik, tidak ditampilkan sebagai langkah.
    if (item.type === "perf") return;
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

  // RSVP digabung ke kotak kunjungan tempat RSVP itu dikirim: kunjungan terakhir yang dimulai
  // sebelum RSVP masuk (maks. 6 jam sebelumnya). Yang tidak cocok tampil sendiri.
  const lepas = [];
  rsvps.forEach((r) => {
    const t = new Date(r.created_at);
    const k = kunjungan
      .filter((x) => new Date(x.v.created_at) <= t && t - new Date(x.v.created_at) <= 6 * 3600e3)
      .sort((a, b) => new Date(b.v.created_at) - new Date(a.v.created_at))[0];
    if (k) (k.rsvp ||= []).push(r);
    else lepas.push(r);
  });

  // Satu linimasa: kunjungan + RSVP + pratinjau link, urut waktu.
  // Saat filter IP aktif hanya kunjungan dari IP itu (beserta RSVP yang dikirim di kunjungan itu).
  const linimasa = [
    ...kunjungan.map((k) => ({ t: k.v.created_at, k })),
    ...(aktif ? [] : lepas.map((r) => ({ t: r.created_at, r }))),
    ...(aktif ? [] : pratinjau.map((p) => ({ t: p.created_at, p }))),
  ].sort((a, b) => new Date(a.t) - new Date(b.t));
  const totalDurasi = kunjungan.reduce((n, k) => n + k.durasi, 0);
  const ipTampil = new Set(tampil.map((v) => v.ip).filter(Boolean)).size;
  const tabLabel = TABS.find(([id]) => id === tab)?.[1] || "daftar";
  const kembali = `/admin?tab=${tab}${tab === "beranda" ? "#per-penerima" : ""}`;

  return (
    <section className={s.section}>
      <Link href={kembali} className={s.backLink}>
        <span aria-hidden="true">←</span> Kembali ke {tabLabel}
      </Link>
      <h2 className={s.h2}>
        Riwayat Akses: {label}
        <InfoTip>
          <TipPara>Semua kunjungan, langkah di halaman undangan, dan RSVP dari link penerima ini, urut waktu.</TipPara>
          {ipNo.size > 1 && (
            <TipPara>
              Dibuka dari {ipNo.size} alamat IP berbeda — kemungkinan link ini diteruskan ke orang lain (mis. grup WA).
              Urutan IP (ke-1, ke-2, …) mengikuti kapan IP itu pertama kali membuka link.
            </TipPara>
          )}
          {merged.length > 0 && (
            <TipPara>Termasuk nama yang digabung: {merged.map((m) => m.label).join(", ")}.</TipPara>
          )}
          {aktif && (
            <TipPara>
              Filter IP aktif: menampilkan {tampil.length} dari {tamu.length} kunjungan. Pratinjau link disembunyikan.
            </TipPara>
          )}
        </InfoTip>
      </h2>
      <section className={s.stats}>
        <Stat label="Kunjungan" value={aktif ? `${tampil.length} / ${tamu.length}` : tamu.length} />
        <Stat label="IP berbeda" value={aktif ? `${ipTampil} / ${ipNo.size}` : ipNo.size} />
        <Stat label="Total lama membaca" value={durasi(totalDurasi)} />
        <Stat label="Sampai bagian RSVP" value={`${kunjungan.filter((k) => k.sampaiRsvp).length}×`} />
        <Stat
          label="RSVP"
          value={sudahRsvp ? "Sudah" : "Belum"}
          action={!sudahRsvp && <ReminderButton text={reminderMessage(label, inviteLink(base, label, param))} />}
        />
      </section>
      {ipNo.size > 1 && (
        <AutoFilter className={s.filters}>
          <input type="hidden" name="tab" value={tab} />
          <input type="hidden" name="tamu" value={nama} />
          <Select
            name="ip"
            defaultValue={pilihIp}
            className={`${s.input} ${s.ipSelect}`}
            aria-label="Filter IP"
            options={[
              { value: "", label: `Semua IP (${ipNo.size})` },
              ...opsiIp.map((o) => ({ value: o.ip, label: o.teks })),
            ]}
          />
          {aktif && (
            <Link href={`/admin?tab=${tab}&tamu=${encodeURIComponent(nama)}`} className={s.resetButton}>
              ✕ Reset
            </Link>
          )}
        </AutoFilter>
      )}
      {!linimasa.length && (
        <p className={s.muted}>{aktif ? "Tidak ada kunjungan dari IP ini." : "Belum ada aktivitas untuk nama ini."}</p>
      )}
      <ol className={s.timeline}>
        {linimasa.map((e, i) => {
          if (e.p)
            return (
              <li key={`p${i}`} className={s.tlMinor}>
                <span className={s.tlTime}>{waktu(e.t)}</span>
                Pratinjau link dibuat ({KIND[kindOf(e.p)]}) — tanda undangan terkirim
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
          const { v, items, durasi: lama, sampaiRsvp, rsvp } = e.k;
          return (
            <li key={`k${i}`} className={rsvp ? `${s.tlVisit} ${s.tlRsvp}` : s.tlVisit}>
              <div>
                <span className={s.tlTime}>{waktu(e.t)}</span>
                {v.ip ? (
                  <>
                    <b>IP {v.ip}</b>{" "}
                    <span className={s.muted}>
                      ({ipNo.get(v.ip) === 1 ? "IP pertama yang membuka" : `IP ke-${ipNo.get(v.ip)}`})
                    </span>{" "}
                    membuka link
                  </>
                ) : (
                  <b>Membuka link</b>
                )}{" "}
                · {perangkat(v.user_agent)}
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
              {rsvp?.map((r) => (
                <div key={`${r.jenis}${r.id}${r.created_at}`} className={s.tlRsvpBox}>
                  <span className={s.tlTime}>{jam(r.created_at)}</span>
                  <b>{r.jenis === "rsvp" ? "Mengirim RSVP" : "Jawaban RSVP sebelum diubah"}</b> atas nama {r.name} —{" "}
                  {r.attendance === "yes" ? `hadir (${r.pax} orang)` : "tidak hadir"}
                  {r.message && <div className={`${s.muted} ${s.tlQuote}`}>“{r.message}”</div>}
                </div>
              ))}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
