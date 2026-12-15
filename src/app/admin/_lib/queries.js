// Query bersama untuk halaman admin dan ekspor CSV.
// Kunci penghubung antar tabel: lower(trim(invited_to)).

export const LIMIT = 1000;
// Baris per halaman bawaan untuk tabel di admin (bisa diganti 10/25/50 lewat ?per=).
export const PAGE_SIZE = 10;

const STATUSES = ["belum", "dibuka", "rsvp", "pernah", "kembali", "ig", "wa", "fb", "hadir", "tidak", "ucapan"];

// Filter dari query string: q (teks), dari & sampai (tanggal WIB, YYYY-MM-DD).
export function readFilters(params = {}) {
  const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : null);
  return {
    q: String(params.q || "")
      .trim()
      .slice(0, 100),
    from: date(params.dari),
    to: date(params.sampai),
    // Sumber kunjungan: asli (bawaan), bot (pratinjau Meta + pemindai server), semua.
    sumber: ["bot", "semua"].includes(params.sumber) ? params.sumber : "asli",
    // Undangan Terkirim: belum/dibuka/rsvp/pernah/kembali/ig/wa; RSVP: hadir/tidak/ucapan.
    status: STATUSES.includes(params.status) ? params.status : "",
  };
}

const like = (q) => `%${q.replace(/[\\%_]/g, (m) => "\\" + m)}%`;

export function fetchRsvp(sql, f, limit = LIMIT, offset = 0) {
  return sql`
    SELECT *, count(*) OVER()::int AS _total,
           count(*) FILTER (WHERE edit_count > 0) OVER()::int AS _edited
    FROM rsvp
    WHERE (${f.q} = '' OR name ILIKE ${like(f.q)} OR invited_to ILIKE ${like(f.q)} OR message ILIKE ${like(f.q)})
      AND (${f.from}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date >= ${f.from}::date)
      AND (${f.to}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date <= ${f.to}::date)
      AND (${f.status} <> 'hadir' OR attendance = 'yes')
      AND (${f.status} <> 'tidak' OR attendance = 'no')
      AND (${f.status} <> 'ucapan' OR trim(message) <> '')
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}`;
}

export function fetchVisits(sql, f, limit = LIMIT, offset = 0) {
  return sql`
    SELECT *, count(*) OVER()::int AS _total FROM visit_kinds
    WHERE (${f.sumber} = 'semua' OR (${f.sumber} = 'asli' AND kind = 'tamu') OR (${f.sumber} = 'bot' AND kind <> 'tamu'))
      AND (${f.q} = '' OR invited_to ILIKE ${like(f.q)} OR ip ILIKE ${like(f.q)}
           OR city ILIKE ${like(f.q)} OR region ILIKE ${like(f.q)} OR user_agent ILIKE ${like(f.q)})
      AND (${f.from}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date >= ${f.from}::date)
      AND (${f.to}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date <= ${f.to}::date)
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}`;
}

export function fetchClicks(sql, f, limit = LIMIT, offset = 0) {
  return sql`
    SELECT *, count(*) OVER()::int AS _total FROM clicks_asli
    WHERE (${f.q} = '' OR invited_to ILIKE ${like(f.q)} OR label ILIKE ${like(f.q)}
           OR element_id ILIKE ${like(f.q)} OR section ILIKE ${like(f.q)} OR href ILIKE ${like(f.q)})
      AND (${f.from}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date >= ${f.from}::date)
      AND (${f.to}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date <= ${f.to}::date)
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}`;
}

export function fetchEvents(sql, f, limit = LIMIT, offset = 0) {
  return sql`
    SELECT *, count(*) OVER()::int AS _total FROM events_asli
    WHERE (${f.q} = '' OR invited_to ILIKE ${like(f.q)} OR type ILIKE ${like(f.q)} OR name ILIKE ${like(f.q)})
      AND (${f.from}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date >= ${f.from}::date)
      AND (${f.to}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date <= ${f.to}::date)
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}`;
}

// Undangan terkirim per penerima link: kapan link dikirim (terdeteksi dari pratinjau Meta/pemindai),
// apakah tamunya sudah membuka sendiri, dan status RSVP-nya.
// Nilai status yang berlaku untuk daftar Undangan Terkirim.
export const SENT_FILTERS = ["belum", "dibuka", "rsvp", "pernah", "kembali", "ig", "wa", "fb"];

// Nama yang disembunyikan / digabung (untuk ditampilkan dan dibatalkan di Undangan Terkirim).
export function fetchAliases(sql) {
  return sql`SELECT k, label, into_k, into_label, created_at FROM sent_alias WHERE NOT keep ORDER BY created_at DESC`;
}

// Ketikan setengah jadi yang disembunyikan otomatis (yang belum ditandai tetap tampil / dirapikan manual).
export function fetchAutoHidden(sql) {
  return sql`
    SELECT h.k, h.label, h.lengkap, h.t FROM sent_auto_hidden h
    LEFT JOIN sent_alias a ON a.k = h.k
    WHERE a.k IS NULL
    ORDER BY h.t DESC, length(h.k) DESC`;
}

// Aplikasi tempat link dibuka, dari user agent / referrer tamu: browser dalam aplikasi Instagram
// ("Instagram 458…", referrer instagram.com) atau Facebook/Messenger (FBAN/FBAV/FB_IAB); selain itu WhatsApp.
export function appDari(ua = "", ref = "") {
  if (/Instagram/.test(ua || "") || /instagram\.com/i.test(ref || "")) return "ig";
  if (/FBAN|FBAV|FB_IAB|FBIOS|Messenger/.test(ua || "") || /facebook\.com/i.test(ref || "")) return "fb";
  return "wa";
}

export async function fetchSent(sql, f) {
  const rows = await sql`
    SELECT max(k.label) AS invited_to,
           max(k.param) AS param,
           min(k.created_at) FILTER (WHERE k.kind NOT IN ('tamu', 'rsvp')) AS dikirim,
           min(k.created_at) AS awal,
           -- Pratinjau Meta: Instagram memakai user agent tetap (Chrome Windows, "Android 10; K", iPhone
           -- "Version/17.0", Android "Build/");
           -- pratinjau dari Facebook memakai user agent lain (mis. iPhone pengirim).
           -- Urutan aplikasi pratinjau; yang pertama = jalur kirim, berikutnya = diteruskan penerima.
           array_agg(CASE WHEN k.kind = 'meta' THEN (CASE WHEN k.fb THEN 'fb' ELSE 'ig' END) ELSE k.kind END
                     ORDER BY k.created_at) FILTER (WHERE k.kind IN ('meta', 'wa')) AS apps,
           count(*) FILTER (WHERE k.kind NOT IN ('tamu', 'rsvp'))::int AS pratinjau,
           count(*) FILTER (WHERE k.kind = 'tamu')::int AS dibuka,
           min(k.created_at) FILTER (WHERE k.kind = 'tamu') AS pertama,
           max(k.created_at) FILTER (WHERE k.kind = 'tamu') AS terakhir,
           -- Browser tamu saat pertama membuka: dipakai menebak aplikasi pengirim bila tanpa pratinjau.
           (array_agg(k.ua ORDER BY k.created_at) FILTER (WHERE k.kind = 'tamu'))[1] AS ua_pertama,
           (array_agg(k.ref ORDER BY k.created_at) FILTER (WHERE k.kind = 'tamu'))[1] AS ref_pertama,
           max(r.name) AS rsvp_name, max(r.attendance) AS attendance, max(r.pax) AS pax
    FROM (
      -- Nama yang digabung dihitung ke penerima tujuannya; yang disembunyikan dibuang.
      SELECT coalesce(nullif(a.into_k, ''), u.k) AS k,
             CASE WHEN a.into_k <> '' THEN a.into_label ELSE u.label END AS label,
             u.param, u.kind, u.created_at, u.fb, u.ua, u.ref
      FROM (
        -- "server" (luar negeri tanpa klik) dari IP yang juga pernah tercatat sebagai tamu penerima ini
        -- = tamu itu sendiri yang membuka ulang (mis. tamu di luar negeri), bukan pemindai link.
        SELECT lower(trim(v.invited_to)) AS k, v.invited_to AS label, v.param,
               CASE WHEN v.kind = 'server' AND EXISTS (
                      SELECT 1 FROM visit_kinds t
                      WHERE t.kind = 'tamu' AND t.ip = v.ip AND lower(trim(t.invited_to)) = lower(trim(v.invited_to)))
                    THEN 'tamu' ELSE v.kind END AS kind,
               v.created_at,
               v.user_agent !~ '(Windows NT|Android 10; K[)]|Version/17[.]0 Mobile|Build/)' AS fb,
               v.user_agent AS ua, v.referrer AS ref
        FROM visit_kinds v WHERE v.invited_to <> ''
        -- Nama link dari RSVP juga dihitung: tamu bisa RSVP sebelum kunjungannya tercatat.
        UNION ALL
        SELECT lower(trim(invited_to)), invited_to, CASE WHEN is_nasution THEN 'kepada' ELSE 'to' END,
               'rsvp', created_at, false, '', ''
        FROM rsvp WHERE invited_to <> ''
      ) u
      LEFT JOIN sent_alias a ON a.k = u.k
      LEFT JOIN sent_auto_hidden h ON h.k = u.k
      -- Dibuang: disembunyikan manual, atau ketikan setengah jadi (kecuali ditandai tetap tampil).
      WHERE (a.k IS NULL OR a.into_k <> '' OR a.keep)
        AND (h.k IS NULL OR a.keep OR a.into_k <> '')
    ) k
    LEFT JOIN (
      SELECT DISTINCT ON (mk) mk AS k, name, attendance, pax FROM (
        SELECT coalesce(nullif(a.into_k, ''), lower(trim(r.invited_to))) AS mk, r.*
        FROM rsvp r LEFT JOIN sent_alias a ON a.k = lower(trim(r.invited_to))
        WHERE r.invited_to <> ''
      ) x ORDER BY mk, created_at DESC
    ) r ON r.k = k.k
    WHERE (${f.q} = '' OR k.label ILIKE ${like(f.q)})
    GROUP BY k.k
    ORDER BY coalesce(min(k.created_at) FILTER (WHERE k.kind NOT IN ('tamu', 'rsvp')), min(k.created_at)) DESC`;
  // Tanpa jejak pratinjau (IG/FB/WA/pemindai): aplikasi pengirim ditebak dari browser tamu saat
  // pertama membuka (browser dalam aplikasi Instagram/Facebook), selain itu dianggap WhatsApp.
  // Waktunya diperkirakan dari saat pertama dibuka (paling lambat terkirim saat itu).
  // Dengan pratinjau: aplikasi pratinjau pertama = jalur kirim; aplikasi lain sesudahnya = link
  // diteruskan penerima (mis. dikirim via Facebook lalu ditempel penerima di WhatsApp).
  const withStatus = rows.map((g) => {
    const apps = g.apps || [];
    // Tanpa pratinjau: aplikasi dari browser tamu saat pertama membuka.
    const dariBrowser = g.dikirim ? "" : appDari(g.ua_pertama, g.ref_pertama);
    const kirim = apps[0] || dariBrowser; // kosong = hanya pemindai link
    return {
      ...g,
      kirim,
      diteruskan: [...new Set(apps.filter((a) => a !== kirim))],
      lewat_meta: kirim === "ig",
      lewat_fb: kirim === "fb",
      lewat_wa: kirim === "wa",
      dikirim: g.dikirim || g.pertama || g.awal,
      status: g.attendance ? "rsvp" : g.dibuka ? "dibuka" : "belum",
    };
  });
  const match =
    {
      ig: (g) => g.lewat_meta,
      wa: (g) => g.lewat_wa,
      fb: (g) => g.lewat_fb,
      pernah: (g) => g.dibuka > 0,
      kembali: (g) => g.dibuka > 1,
    }[f.status] || ((g) => g.status === f.status);
  return f.status && SENT_FILTERS.includes(f.status) ? withStatus.filter(match) : withStatus;
}
