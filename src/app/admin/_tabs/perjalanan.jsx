// Perjalanan per tamu (dibuka lewat ?tamu=nama).
import Link from "next/link";
import ReminderButton from "@/app/admin/_components/reminder-button";
import { perangkatDetail } from "@/app/admin/_lib/device";
import { inviteLink, reminderMessage } from "@/app/admin/_lib/wa-template";
import { KIND, SECTION_LABEL, durasi, jam, lokasi, perangkat, waktu } from "@/app/admin/_lib/format";
import { siteUrl } from "@/app/admin/_lib/site-url";
import { Stat } from "@/app/admin/_components/ui";
import s from "@/app/admin/admin.module.css";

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

export async function Perjalanan({ sql, nama, tab }) {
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
