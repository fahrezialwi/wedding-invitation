"use client";

// Kerangka (skeleton) selama data admin dimuat. Bentuknya mengikuti tab yang dibuka:
// label, filter, judul, dan kepala tabel asli tetap tampil; hanya isi data yang berkilau.
import { useSearchParams } from "next/navigation";
import wedding from "../../config/wedding.json";
import s from "./admin.module.css";

const Bar = ({ w = "100%", h = 12, m }) => (
  <span className={s.skel} style={{ width: w, height: h, margin: m }} aria-hidden="true" />
);

const PER_OPTIONS = [10, 25, 50];
const TABS = [
  ["beranda", "Beranda"],
  ["pengunjung", "Pengunjung"],
  ["undangan-terkirim", "Undangan Terkirim"],
  ["rsvp-ucapan", "RSVP & Ucapan"],
  ["aktivitas-klik", "Aktivitas Klik"],
  ["template-undangan", "Template Undangan"],
];
const OLD_TABS = {
  rangkuman: "beranda",
  terkirim: "undangan-terkirim",
  ucapan: "rsvp-ucapan",
  klik: "aktivitas-klik",
  undangan: "template-undangan",
};
const SUMBER = { asli: "Tamu asli", bot: "Pratinjau link & bot", semua: "Semua" };
const RSVP_STATUS = { hadir: "Hadir", tidak: "Tidak hadir", ucapan: "Ada ucapan" };
const SENT_STATUS = {
  belum: "Belum dibuka",
  dibuka: "Sudah dibuka",
  rsvp: "Sudah RSVP",
  pernah: "Pernah dibuka tamu",
  kembali: "Dibuka lebih dari sekali",
  ig: "Undangan via IG",
  wa: "Undangan via WA",
};

// params: objek searchParams biasa (dari server) atau URLSearchParams (dari useSearchParams).
function readTab(params) {
  const p = params instanceof URLSearchParams ? params : new URLSearchParams(
    Object.entries(params || {}).filter(([, v]) => typeof v === "string"),
  );
  const asked = OLD_TABS[p.get("tab")] || p.get("tab");
  return [p, TABS.some(([k]) => k === asked) ? asked : "beranda"];
}

function Stats({ labels }) {
  return (
    <section className={s.stats}>
      {labels.map((label) => (
        <div key={label} className={s.stat}>
          <Bar w="40%" h={22} m="4px 0" />
          <div className={s.statLabel}>{label}</div>
        </div>
      ))}
    </section>
  );
}

// Filter tampil seperti aslinya (dengan nilai dari alamat), hanya tidak bisa diklik.
function Filters({ p, placeholder, select, dates = true, exports = ["Unduh CSV"] }) {
  return (
    <div className={s.filters} style={{ pointerEvents: "none" }} aria-hidden="true">
      <input
        readOnly
        tabIndex={-1}
        defaultValue={p.get("q") || ""}
        placeholder={placeholder}
        className={`${s.input} ${s.search}`}
      />
      {select && (
        <select tabIndex={-1} className={s.input} value="x" onChange={() => {}}>
          <option value="x">{select}</option>
        </select>
      )}
      {dates && (
        <>
          <label className={s.dateLabel}>
            Dari
            <input type="date" readOnly tabIndex={-1} defaultValue={p.get("dari") || ""} className={s.input} />
          </label>
          <label className={s.dateLabel}>
            Sampai
            <input type="date" readOnly tabIndex={-1} defaultValue={p.get("sampai") || ""} className={s.input} />
          </label>
        </>
      )}
      {exports.map((label) => (
        <span key={label} className={s.exportLink}>
          ⬇ {label}
        </span>
      ))}
    </div>
  );
}

// cols: [judul kolom, lebar batang, ada baris kedua?]
function Table({ cols, rows }) {
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <thead>
          <tr>
            {cols.map(([label], i) => (
              <th key={i}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, r) => (
            <tr key={r}>
              {cols.map(([, w, two], i) => (
                <td key={i}>
                  <Bar w={w} h={13} m="3px 0" />
                  {two && <Bar w="60%" h={10} m="5px 0 2px" />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Pager() {
  return (
    <nav className={s.pager} aria-hidden="true">
      <div className={s.pagerInfo}>
        <Bar w={190} h={28} m="0" />
      </div>
      <div className={s.pagerLinks}>
        <Bar w={300} h={28} m="0" />
      </div>
    </nav>
  );
}

const Heading = ({ children }) => (
  <h2 className={s.h2} style={{ display: "flex", alignItems: "center", gap: 6 }}>
    {children} <Bar w={42} h={15} m="0" />
  </h2>
);

function Beranda({ rows }) {
  return (
    <>
      <Stats
        labels={[
          "Kunjungan tamu",
          "Undangan via IG",
          "Undangan via WA",
          "Penerima yang membuka",
          "Belum dibuka",
          "Penerima yang kembali lagi",
          "Dibuka hari ini",
          "Rata-rata lama membaca",
          "Klik tombol",
          "IP unik",
          "RSVP masuk",
          "Ucapan",
          "Hadir",
          "Tidak hadir",
        ]}
      />
      <section className={s.section}>
        <h2 className={s.h2}>Kunjungan per hari</h2>
        <p className={s.note}>30 hari terakhir (WIB), hanya tamu asli. Arahkan kursor ke batang untuk detail.</p>
        <div className={s.chartCard}>
          <div className={s.chart} style={{ height: 244 }}>
            <Bar w="100%" h="100%" m="0" />
          </div>
        </div>
      </section>
      <div className={s.grid2}>
        {[
          "Dari buka link sampai RSVP",
          "Kecepatan buka undangan",
          "Sampai mana tamu menggulir",
          "Lama membaca per kunjungan",
          "Video prewedding",
          "Galeri dilihat",
        ].map((title) => (
          <section key={title} className={s.rankCard}>
            <h3 className={s.h3}>{title}</h3>
            <Bar w="85%" h={10} />
            {Array.from({ length: 5 }, (_, j) => (
              <Bar key={j} w={`${95 - j * 12}%`} h={12} m="12px 0" />
            ))}
          </section>
        ))}
      </div>
      <section className={s.section}>
        <Heading>Per penerima link</Heading>
        <Table
          rows={rows}
          cols={[
            ["Penerima link", "70%"],
            ["Param", "40%"],
            ["Dibuka", "30%"],
            ["Lama membaca", "50%"],
            ["Klik", "30%"],
            ["Pertama dibuka", "80%"],
            ["Terakhir dibuka", "80%"],
            ["RSVP", "50%"],
          ]}
        />
        <Pager />
      </section>
    </>
  );
}

function Pengunjung({ p, rows }) {
  const sumber = SUMBER[p.get("sumber")] ? p.get("sumber") : "asli";
  const cols = [
    ["Waktu", "85%"],
    ["Penerima link", "60%"],
    ["Param", "30%"],
    ["Lokasi", "80%"],
    ["IP", "80%"],
    ["Perangkat", "70%", true],
    ["Browser", "70%", true],
  ];
  if (sumber !== "asli") cols.push(["Sumber", "60%"]);
  return (
    <section className={s.section}>
      <Filters p={p} placeholder="Cari penerima / kota / IP / perangkat" select={SUMBER[sumber]} />
      <Heading>Pengunjung</Heading>
      <Table rows={rows} cols={cols} />
      <Pager />
    </section>
  );
}

function Terkirim({ p, rows }) {
  return (
    <section className={s.section}>
      <Stats
        labels={["Penerima link", "Undangan via IG", "Undangan via WA", "Belum dibuka", "Sudah dibuka", "Sudah RSVP"]}
      />
      <Filters
        p={p}
        placeholder="Cari nama penerima"
        select={SENT_STATUS[p.get("status")] || "Semua status"}
        dates={false}
      />
      <Heading>Undangan</Heading>
      <p className={s.note}>
        Salin pengingat = pesan WA berisi link pribadi penerima (hanya yang belum RSVP). Atur = gabungkan nama salah
        ketik ke nama yang benar, atau sembunyikan dari daftar.
      </p>
      <Table
        rows={rows}
        cols={[
          ["Penerima link", "70%", true],
          ["Dikirim", "85%", true],
          ["Status", "75%"],
          ["Dibuka tamu", "70%", true],
          ["RSVP", "40%"],
          ["Aksi", "80%"],
        ]}
      />
      <Pager />
    </section>
  );
}

function Ucapan({ p, rows }) {
  return (
    <section className={s.section}>
      <Filters
        p={p}
        placeholder="Cari nama / penerima / isi ucapan"
        select={RSVP_STATUS[p.get("status")] || "Semua RSVP"}
      />
      <Heading>RSVP &amp; Ucapan</Heading>
      <Table
        rows={rows}
        cols={[
          ["Waktu", "85%"],
          ["Nama", "60%"],
          ["Penerima link", "70%"],
          ["Kehadiran", "70%"],
          ["Orang", "30%"],
          ["Ucapan", "90%", true],
          ["", "80%"],
        ]}
      />
      <Pager />
    </section>
  );
}

function Klik({ p, rows }) {
  return (
    <>
      <section className={s.section}>
        <Heading>Klik per tombol</Heading>
        <Table
          rows={rows}
          cols={[
            ["Tombol / tautan", "70%"],
            ["ID elemen", "60%"],
            ["Section", "60%"],
            ["Total klik", "30%"],
            ["Penerima link berbeda", "25%"],
            ["Kunjungan berbeda", "25%"],
          ]}
        />
        <Pager />
      </section>
      <section className={s.section}>
        <Filters p={p} placeholder="Cari penerima / tombol / section" exports={["Unduh CSV", "Unduh CSV aktivitas"]} />
        <Heading>Riwayat klik</Heading>
        <Table
          rows={rows}
          cols={[
            ["Waktu", "85%"],
            ["Penerima link", "60%"],
            ["Param", "30%"],
            ["Tombol / tautan", "70%"],
            ["Section", "60%"],
            ["Tujuan", "80%"],
            ["IP", "80%"],
          ]}
        />
      </section>
    </>
  );
}

function Umum() {
  return (
    <div className={s.grid2}>
      {Array.from({ length: 2 }, (_, i) => (
        <section key={i} className={s.rankCard}>
          <Bar w="45%" h={14} />
          {Array.from({ length: 6 }, (_, j) => (
            <Bar key={j} w={`${92 - j * 8}%`} h={12} m="12px 0" />
          ))}
        </section>
      ))}
    </div>
  );
}

export function ContentSkeleton({ params }) {
  const [p, tab] = readTab(params);
  const per = Number.parseInt(p.get("per"), 10);
  const rows = PER_OPTIONS.includes(per) ? per : PER_OPTIONS[0];
  let body;
  if (p.get("tamu") || tab === "template-undangan") body = <Umum />;
  else if (tab === "pengunjung") body = <Pengunjung p={p} rows={rows} />;
  else if (tab === "undangan-terkirim") body = <Terkirim p={p} rows={rows} />;
  else if (tab === "rsvp-ucapan") body = <Ucapan p={p} rows={rows} />;
  else if (tab === "aktivitas-klik") body = <Klik p={p} rows={rows} />;
  else body = <Beranda rows={rows} />;
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <div className={s.loadingRow}>
        <span className={s.spinner} aria-hidden="true" />
        Memuat data…
      </div>
      {body}
    </div>
  );
}

// Dipakai loading.jsx: muatan pertama (sebelum cek login & menu selesai).
export function AdminSkeleton({ params }) {
  const [, tab] = readTab(params);
  return (
    <div className={s.wrap}>
      <div className={s.page}>
        <header className={s.header}>
          <h1 className={s.title}>{wedding.hashtag} Admin</h1>
          <div className={s.headerActions} aria-hidden="true">
            <span className={s.linkButton}>
              <span className={s.refreshIcon}>↻</span>
              Refresh data
            </span>
            <span className={s.linkButton}>Keluar</span>
          </div>
        </header>
        <nav className={s.tabs} aria-hidden="true">
          {TABS.map(([key, label]) => (
            <span key={key} className={key === tab ? s.tabActive : s.tab}>
              {label}
            </span>
          ))}
        </nav>
        <ContentSkeleton params={params} />
      </div>
    </div>
  );
}

// Untuk loading.jsx (tidak menerima searchParams): baca dari alamat di browser.
// Harus di dalam <Suspense> agar build tidak gagal.
export function AdminSkeletonFromUrl() {
  return <AdminSkeleton params={useSearchParams()} />;
}
