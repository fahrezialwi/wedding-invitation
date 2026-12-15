// Komponen kecil yang dipakai lebih dari satu tab admin.
import Link from "next/link";
import AutoFilter from "@/app/admin/_components/auto-filter";
import { PAGE_SIZE } from "@/app/admin/_lib/queries";
import { browserInfo, perangkatDetail } from "@/app/admin/_lib/device";
import { PER_OPTIONS, RSVP_STATUS, isPageParam, perOf, perangkat } from "@/app/admin/_lib/format";
import s from "@/app/admin/admin.module.css";
import Select from "@/components/ui/select";

export function PerangkatCell({ v }) {
  const os = perangkat(v.user_agent).split(" · ")[0];
  const detail = perangkatDetail(v);
  return (
    <>
      {os}
      {detail && detail !== os && <div className={s.muted}>{detail}</div>}
    </>
  );
}

export function BrowserCell({ ua }) {
  const b = browserInfo(ua || "");
  return (
    <td title={ua}>
      {b.nama}
      {b.versi && <span className={s.muted}> {b.versi}</span>}
      {b.catatan && <div className={s.muted}>{b.catatan}</div>}
    </td>
  );
}

// Daftar batang horizontal (peringkat / corong). percent = tampilkan persentase dari total.
export function BarList({ rows, empty, total, percent }) {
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

export function RsvpCell({ attendance, pax, nama }) {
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

export function Filters({ tab, f, placeholder, jenis, extraExport, sumber, rsvpStatus }) {
  const status = rsvpStatus && RSVP_STATUS[f.status] ? f.status : "";
  return (
    <AutoFilter className={s.filters}>
      <input type="hidden" name="tab" value={tab} />
      <input name="q" defaultValue={f.q} placeholder={placeholder} className={`${s.input} ${s.search}`} />
      {sumber && (
        <Select
          name="sumber"
          defaultValue={f.sumber}
          className={s.input}
          aria-label="Sumber kunjungan"
          options={[
            { value: "asli", label: "Tamu asli" },
            { value: "bot", label: "Pratinjau link & bot" },
            { value: "semua", label: "Semua" },
          ]}
        />
      )}
      {rsvpStatus && (
        <Select
          name="status"
          defaultValue={status}
          className={s.input}
          aria-label="Status RSVP"
          options={[
            { value: "", label: "Semua RSVP" },
            ...Object.entries(RSVP_STATUS).map(([k, v]) => ({ value: k, label: v })),
          ]}
        />
      )}
      <label className={s.dateLabel}>
        Dari
        <input type="date" name="dari" defaultValue={f.from || ""} className={s.input} />
      </label>
      <label className={s.dateLabel}>
        Sampai
        <input type="date" name="sampai" defaultValue={f.to || ""} className={s.input} />
      </label>
      {(f.q || f.from || f.to || f.sumber !== "asli" || status) && (
        <Link href={`/admin?tab=${tab}`} className={s.resetButton}>
          ✕ Reset
        </Link>
      )}
      <ExportLink jenis={jenis} f={f} />
      {extraExport && <ExportLink jenis={extraExport[0]} f={f} label={extraExport[1]} />}
    </AutoFilter>
  );
}

export function ExportLink({ jenis, f, label = "Unduh CSV" }) {
  const q = new URLSearchParams({ jenis });
  if (f.q) q.set("q", f.q);
  if (f.from) q.set("dari", f.from);
  if (f.to) q.set("sampai", f.to);
  if (f.sumber && f.sumber !== "asli") q.set("sumber", f.sumber);
  if (f.status) q.set("status", f.status);
  return (
    <a href={`/admin/export?${q}`} className={s.exportLink}>
      ⬇ {label}
    </a>
  );
}

// Navigasi halaman: tetap membawa filter dan halaman tabel lain di URL.
export function Pager({ params, name, page, total, anchor }) {
  const per = perOf(params);
  // Tidak perlu navigasi bila semua data muat dalam pilihan terkecil.
  if (total <= PER_OPTIONS[0]) return null;
  const pages = Math.max(1, Math.ceil(total / per));
  const keep = (skip) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params || {}))
      if (typeof v === "string" && v && k !== "pesan" && !skip(k)) q.set(k, v);
    return q;
  };
  const tail = anchor ? `#${anchor}` : "";
  const href = (n) => {
    const q = keep((k) => k === name);
    if (n > 1) q.set(name, String(n));
    return `/admin?${q}${tail}`;
  };
  const perHref = (n) => {
    const q = keep((k) => k === "per" || isPageParam(k));
    if (n !== PAGE_SIZE) q.set("per", String(n));
    return `/admin?${q}${tail}`;
  };
  // Tampilkan halaman pertama, terakhir, dan dua di sekitar halaman aktif.
  const nums = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pages])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  const from = Math.min(total, (page - 1) * per + 1);
  const to = Math.min(total, page * per);
  return (
    <nav className={s.pager} aria-label="Halaman">
      <div className={s.pagerInfo}>
        <span className={s.muted}>
          {from}–{to} dari {total}
        </span>
        <span className={s.pagerPer}>
          <span className={s.muted}>Tampilkan</span>
          {PER_OPTIONS.map((n) =>
            n === per ? (
              <span key={n} className={s.pagerCurrent} aria-current="true">
                {n}
              </span>
            ) : (
              <a key={n} href={perHref(n)}>
                {n}
              </a>
            ),
          )}
        </span>
      </div>
      {pages > 1 && (
        <div className={s.pagerLinks}>
          {page > 1 ? <a href={href(page - 1)}>‹ Sebelumnya</a> : <span className={s.pagerOff}>‹ Sebelumnya</span>}
          {nums.map((n, i) => (
            <span key={n} className={s.pagerGroup}>
              {i > 0 && n - nums[i - 1] > 1 && <span className={s.muted}>…</span>}
              {n === page ? (
                <span className={s.pagerCurrent} aria-current="page">
                  {n}
                </span>
              ) : (
                <a href={href(n)}>{n}</a>
              )}
            </span>
          ))}
          {page < pages ? <a href={href(page + 1)}>Berikutnya ›</a> : <span className={s.pagerOff}>Berikutnya ›</span>}
        </div>
      )}
    </nav>
  );
}

// Kotak ringkasan; bila ada href, kotak bisa diklik untuk membuka data yang terfilter.
// Ikon "i" kecil di samping judul; keterangan muncul saat diarahkan kursor / disentuh / difokus.
// Hanya CSS, jadi bisa dipakai di komponen server. Beberapa paragraf: bungkus dengan <TipPara>.
export function InfoTip({ children, label = "Keterangan" }) {
  return (
    <span className={s.infoTip} tabIndex={0} aria-label={label}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="8" cy="4.9" r="0.95" fill="currentColor" />
        <path d="M8 7.2v4.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span role="tooltip" className={s.infoTipBody}>
        {children}
      </span>
    </span>
  );
}
export const TipPara = ({ children }) => <span className={s.tipPara}>{children}</span>;

// action = tombol tambahan di dalam kotak (hanya untuk kotak tanpa href).
export function Stat({ label, value, href, active, action }) {
  const body = (
    <>
      <div className={s.statValue}>{typeof value === "number" ? value.toLocaleString("id-ID") : value}</div>
      <div className={s.statLabel}>{label}</div>
      {action && !href && <div className={s.statAction}>{action}</div>}
    </>
  );
  if (!href) return <div className={s.stat}>{body}</div>;
  return (
    <Link
      href={href}
      className={`${s.stat} ${s.statLink} ${active ? s.statActive : ""}`}
      aria-current={active ? "true" : undefined}
    >
      {body}
    </Link>
  );
}

// Nama penerima link -> halaman perjalanan tamu itu.
export function TamuLink({ tab, nama }) {
  return (
    <Link href={`/admin?${new URLSearchParams({ tab, tamu: nama })}`} className={s.tamuLink}>
      {nama}
    </Link>
  );
}

export function Empty({ cols, children }) {
  return (
    <tr>
      <td colSpan={cols} className={s.empty}>
        {children}
      </td>
    </tr>
  );
}
