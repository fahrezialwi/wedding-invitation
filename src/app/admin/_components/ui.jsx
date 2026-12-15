// Komponen kecil yang dipakai lebih dari satu tab admin.
import Link from "next/link";
import AutoFilter from "@/app/admin/_components/auto-filter";
import InfoTip from "@/app/admin/_components/info-tip";
import { PAGE_SIZE } from "@/app/admin/_lib/queries";
import { browserInfo, perangkatDetail } from "@/app/admin/_lib/device";
import { PER_OPTIONS, RSVP_STATUS, durasi, isPageParam, lokasi, perOf, perangkat, waktu } from "@/app/admin/_lib/format";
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
// Ikon "i" dengan tooltip keterangan (komponen klien, lihat info-tip.jsx). Beberapa paragraf: <TipPara>.
export { default as InfoTip } from "@/app/admin/_components/info-tip";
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

export function IpBreakdown({ ips }) {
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
