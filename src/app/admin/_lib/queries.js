// Query bersama untuk halaman admin dan ekspor CSV.
// Kunci penghubung antar tabel: lower(trim(invited_to)).
import { ringkasDevice } from "@/app/admin/_lib/device";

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

// Device yang pernah membuka undangan dari IP yang juga mengirim pratinjau WhatsApp (per IP).
// Pratinjau WhatsApp tidak menyebut device-nya, jadi pengirim = salah satu device di jaringan itu.
// Juga dikembalikan tiap kunjungannya (per IP) untuk menebak device pengirim dari waktu kirim.
async function fetchDeviceIp(sql) {
  const rows = await sql`
    SELECT ip, created_at, user_agent, device_model, os_version
    FROM visits_asli WHERE ip IN (SELECT ip FROM visit_kinds WHERE kind = 'wa')`;
  const per = rows.reduce((m, r) => m.set(r.ip, [...(m.get(r.ip) || []), { ...r, n: 1 }]), new Map());
  return {
    ringkas: new Map([...per].map(([ip, list]) => [ip, ringkasDevice(list)])),
    kunjungan: per,
  };
}

// Selisih waktu kirim dan kunjungan device di IP yang sama agar device itu dianggap pengirimnya
// (pengirim biasanya membuka undangannya sendiri sekitar waktu mengirim untuk mengecek).
const DEKAT_KIRIM_MS = 10 * 60 * 1000;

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

// Link baru yang dibuat tamu dari link undangannya sendiri: di HP yang sama dengan saat tamu Y membuka
// undangannya, ada rentetan pratinjau WhatsApp (jeda < 2 menit) yang menghapus nama Y huruf demi huruf
// lalu mengetik nama baru X (HP pengirim yang membuat link untuk banyak nama tidak dihitung).
// Hasil: dari = X -> {nama Y, waktu}, ke = Y -> [{nama X, waktu}].
async function fetchLinkTurunan(sql) {
  const rows = await sql`
    SELECT lower(trim(invited_to)) AS k, invited_to AS nama, kind, ip, created_at
    FROM visit_kinds WHERE kind IN ('wa', 'tamu') AND ip IS NOT NULL ORDER BY created_at`;
  const dari = new Map();
  const ke = new Map();
  const perIp = new Map();
  for (const r of rows) perIp.set(r.ip, [...(perIp.get(r.ip) || []), r]);
  for (const list of perIp.values()) {
    // Rentetan pratinjau WA berdekatan.
    const bursts = [];
    for (const r of list) {
      if (r.kind !== "wa") continue;
      const last = bursts.at(-1);
      if (last && new Date(r.created_at) - new Date(last.at(-1).created_at) < 120e3) last.push(r);
      else bursts.push([r]);
    }
    // HP yang membuat link untuk banyak nama = HP pengirim (Anda), bukan tamu yang meneruskan.
    const namaAkhir = new Set(bursts.map((b) => b.at(-1).k).filter((k) => k.length >= 3));
    if (namaAkhir.size > 3) continue;
    for (const b of bursts) {
      const mulai = new Date(b[0].created_at);
      const akhir = b.at(-1);
      const x = akhir.k;
      if (x.length < 3) continue;
      // Y = tamu yang sebelumnya membuka link-nya sendiri dari IP ini, dan namanya dihapus di rentetan ini.
      const pemilik = list.filter(
        (r) => r.kind === "tamu" && r.k !== x && new Date(r.created_at) < mulai && !x.startsWith(r.k),
      );
      const y = [...pemilik]
        .reverse()
        .find((p) => b.some((r) => r.k !== p.k && p.k.startsWith(r.k) && !x.startsWith(r.k)));
      if (!y || dari.has(x)) continue;
      dari.set(x, { nama: y.nama.trim(), waktu: akhir.created_at });
      ke.set(y.k, [...(ke.get(y.k) || []), { nama: akhir.nama.trim(), waktu: akhir.created_at }]);
    }
  }
  return { dari, ke };
}

export async function fetchSent(sql, f) {
  const [rows, turunan, deviceIp, nama, manualRows] = await Promise.all([
    fetchSentRows(sql),
    fetchLinkTurunan(sql),
    fetchDeviceIp(sql),
    sql`SELECT ip, device, nama FROM sender_name`,
    sql`SELECT k, nama FROM sent_sender`,
  ]);
  // Nama diberikan per pasangan IP + device (device "" = belum ada device terlihat di IP itu).
  const namaDi = new Map(nama.map((d) => [`${d.ip}|${d.device}`, d.nama]));
  turunan.manualSender = new Map(manualRows.map((r) => [r.k, r.nama]));
  // Device di IP pengirim (+ nama yang diberikan). Bila tepat satu device dari IP itu membuka undangan
  // dalam ±10 menit dari waktu kirim, device itulah pengirimnya; selain itu semua nama di IP itu.
  turunan.hpDari = (ip, waktu) => {
    const terlihat = deviceIp.ringkas.get(ip) || [];
    const devices = (terlihat.length ? terlihat : [{ label: "", n: 0 }]).map((d) => ({
      ...d,
      nama: namaDi.get(`${ip}|${d.label}`) || "",
    }));
    const t = new Date(waktu).getTime();
    const dekat = ringkasDevice(
      (deviceIp.kunjungan.get(ip) || []).filter(
        (v) => Math.abs(new Date(v.created_at).getTime() - t) <= DEKAT_KIRIM_MS,
      ),
    );
    const tebakan = dekat.length === 1 ? devices.find((d) => d.label === dekat[0].label) : null;
    if (tebakan)
      return { devices, nama: tebakan.nama ? [tebakan.nama] : [], perangkat: [tebakan.label], dariWaktu: true };
    const bernama = devices.filter((d) => d.nama && d.label);
    return {
      devices,
      nama: [...new Set(devices.map((d) => d.nama).filter(Boolean))],
      // Device bernama di IP ini (keterangan di bawah nama pengirim).
      perangkat: bernama.map((d) => d.label),
    };
  };
  return sentWithStatus(rows, turunan, f);
}

function fetchSentRows(sql) {
  return sql`
    SELECT k.k AS key, max(k.label) AS invited_to,
           max(k.param) AS param,
           min(k.created_at) FILTER (WHERE k.kind NOT IN ('tamu', 'rsvp') AND NOT k.fwd) AS dikirim,
           min(k.created_at) AS awal,
           -- Pratinjau Meta: Instagram memakai user agent tetap (Chrome Windows, "Android 10; K", iPhone
           -- "Version/17.0", Android "Build/");
           -- pratinjau dari Facebook memakai user agent lain (mis. iPhone pengirim).
           -- Urutan aplikasi pratinjau; yang pertama = jalur kirim, berikutnya = diteruskan penerima.
           array_agg(CASE WHEN k.kind = 'meta' THEN (CASE WHEN k.fb THEN 'fb' ELSE 'ig' END) ELSE k.kind END
                     ORDER BY k.created_at) FILTER (WHERE k.kind IN ('meta', 'wa') AND NOT k.fwd) AS apps,
           -- Tamu menempel link-nya sendiri di WhatsApp (diteruskan, bukan dikirim oleh Anda).
           bool_or(k.fwd) AS fwd_wa,
           -- HP pengirim = IP pratinjau WhatsApp pertama (bukan tempelan tamu sendiri).
           (array_agg(k.ip ORDER BY k.created_at) FILTER (WHERE k.kind = 'wa' AND NOT k.fwd))[1] AS ip_pengirim,
           (array_agg(k.city ORDER BY k.created_at) FILTER (WHERE k.kind = 'wa' AND NOT k.fwd))[1] AS kota_pengirim,
           -- Untuk link buatan tamu lain: pratinjau WA pertama mana pun (HP tamu pembuatnya).
           (array_agg(k.ip ORDER BY k.created_at) FILTER (WHERE k.kind = 'wa'))[1] AS ip_wa,
           (array_agg(k.city ORDER BY k.created_at) FILTER (WHERE k.kind = 'wa'))[1] AS kota_wa,
           count(*) FILTER (WHERE k.kind NOT IN ('tamu', 'rsvp') AND NOT k.fwd)::int AS pratinjau,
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
             u.param, u.kind, u.created_at, u.fb, u.ua, u.ref, u.fwd, u.ip, u.city
      FROM (
        SELECT lower(trim(v.invited_to)) AS k, v.invited_to AS label, v.param, v.kind, v.created_at,
               v.user_agent !~ '(Windows NT|Android 10; K[)]|Version/17[.]0 Mobile|Build/)' AS fb,
               v.user_agent AS ua, v.referrer AS ref,
               -- Pratinjau WA dari IP yang sama dengan tamu link ini, berselang < 10 menit dari kunjungannya
               -- = tamu sendiri menempel link-nya di WhatsApp untuk diteruskan.
               (v.kind = 'wa' AND EXISTS (
                  SELECT 1 FROM visit_kinds t
                  WHERE t.kind = 'tamu' AND t.ip = v.ip AND lower(trim(t.invited_to)) = lower(trim(v.invited_to))
                    AND abs(extract(epoch FROM t.created_at - v.created_at)) < 600)) AS fwd,
               v.ip, v.city
        FROM visit_kinds v WHERE v.invited_to <> ''
        -- Nama link dari RSVP juga dihitung: tamu bisa RSVP sebelum kunjungannya tercatat.
        UNION ALL
        SELECT lower(trim(invited_to)), invited_to, CASE WHEN is_nasution THEN 'kepada' ELSE 'to' END,
               'rsvp', created_at, false, '', '', false, NULL, NULL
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
    GROUP BY k.k
    ORDER BY coalesce(min(k.created_at) FILTER (WHERE k.kind NOT IN ('tamu', 'rsvp') AND NOT k.fwd), min(k.created_at)) DESC`;
}

function sentWithStatus(rows, turunan, f) {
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
    const autoHp = turunan.dari.has(g.key)
      ? g.ip_wa && { ip: g.ip_wa, kota: g.kota_wa, milik: turunan.dari.get(g.key).nama }
      : kirim === "wa" && g.ip_pengirim
        ? { ip: g.ip_pengirim, kota: g.kota_pengirim, ...turunan.hpDari(g.ip_pengirim, g.dikirim) }
        : null;
    const manual = turunan.manualSender?.get(g.key) || "";
    const hp_pengirim = manual
      ? {
          ip: autoHp?.ip || "",
          kota: autoHp?.kota || "",
          devices: autoHp?.devices || [],
          nama: [manual],
          perangkat: (autoHp?.devices || []).filter((d) => d.nama === manual && d.label).map((d) => d.label),
          manual: true,
        }
      : autoHp;
    return {
      ...g,
      kirim,
      // Diteruskan: aplikasi pratinjau lain sesudah jalur kirim, atau tamu menempel link-nya di WhatsApp
      // (tidak untuk link yang dibuat tamu lain: tempelan itu milik pembuatnya).
      diteruskan: [
        ...new Set([...apps.filter((a) => a !== kirim), ...(g.fwd_wa && !turunan.dari.has(g.key) ? ["wa"] : [])]),
      ],
      // Link ini dibuat tamu lain dari link undangannya / link baru yang dibuat penerima ini.
      dikirim_oleh: turunan.dari.get(g.key) || null,
      pengirim_manual: manual,
      // HP pengirim hanya diketahui untuk kiriman WhatsApp (IG/FB: pratinjau dibuat server Meta),
      // kecuali sudah ditetapkan manual per penerima link.
      hp_pengirim,
      link_baru: turunan.ke.get(g.key) || [],
      lewat_meta: kirim === "ig",
      lewat_fb: kirim === "fb",
      lewat_wa: kirim === "wa",
      dikirim: g.dikirim || g.pertama || g.awal,
      status: g.attendance ? "rsvp" : g.dibuka ? "dibuka" : "belum",
    };
  });
  const q = (f.q || "").toLowerCase();
  const matchQuery = (g) => {
    if (!q) return true;
    const h = g.hp_pengirim;
    return (
      (g.invited_to || "").toLowerCase().includes(q) ||
      (h?.ip || "").toLowerCase().includes(q) ||
      (h?.milik || "").toLowerCase().includes(q) ||
      (g.dikirim_oleh?.nama || "").toLowerCase().includes(q) ||
      (h?.nama || []).join(" / ").toLowerCase().includes(q)
    );
  };
  const match =
    {
      ig: (g) => g.lewat_meta,
      wa: (g) => g.lewat_wa,
      fb: (g) => g.lewat_fb,
      pernah: (g) => g.dibuka > 0,
      kembali: (g) => g.dibuka > 1,
    }[f.status] || ((g) => g.status === f.status);
  return withStatus.filter((g) => matchQuery(g) && (!f.status || !SENT_FILTERS.includes(f.status) || match(g)));
}

// Rincian per alamat IP untuk penerima di halaman ini (satu IP ≈ satu orang/jaringan).
// mergeAliases = true ikut menyertakan kunjungan dari nama yang digabung lewat sent_alias.
// Hasil: Map kunci penerima -> daftar IP, urut dari yang pertama membuka.
export async function fetchIpBreakdown(sql, keys, { mergeAliases = false } = {}) {
  if (!keys.length) return new Map();
  const rows = mergeAliases
    ? await sql`
      WITH v AS (
        SELECT v.*, coalesce(nullif(a.into_k, ''), lower(trim(v.invited_to))) AS k
        FROM visits_asli v
        LEFT JOIN sent_alias a ON a.k = lower(trim(v.invited_to))
        WHERE coalesce(nullif(a.into_k, ''), lower(trim(v.invited_to))) = ANY(${keys})
      ),
      dur AS (
        SELECT s.k, s.ip, sum(d.m)::int AS durasi
        FROM (SELECT DISTINCT k, ip, session_id FROM v WHERE session_id <> '') s
        JOIN (
          SELECT session_id, max(value) AS m FROM events_asli
          WHERE type = 'duration' AND session_id <> '' GROUP BY 1
        ) d ON d.session_id = s.session_id
        GROUP BY s.k, s.ip
      )
      SELECT v.k, v.ip, count(*)::int AS dibuka,
             count(DISTINCT nullif(v.session_id, ''))::int AS sesi,
             count(DISTINCT v.user_agent)::int AS perangkat_n,
             min(v.created_at) AS pertama, max(v.created_at) AS terakhir,
             (array_agg(v.user_agent ORDER BY v.created_at DESC))[1] AS user_agent,
             (array_agg(v.os_version ORDER BY v.created_at DESC))[1] AS os_version,
             (array_agg(v.device_model ORDER BY v.created_at DESC))[1] AS device_model,
             (array_agg(v.screen ORDER BY v.created_at DESC))[1] AS screen,
             (array_agg(v.city ORDER BY v.created_at DESC))[1] AS city,
             (array_agg(v.region ORDER BY v.created_at DESC))[1] AS region,
             (array_agg(v.country ORDER BY v.created_at DESC))[1] AS country,
             coalesce(max(dur.durasi), 0)::int AS durasi
      FROM v
      LEFT JOIN dur ON dur.k = v.k AND dur.ip IS NOT DISTINCT FROM v.ip
      GROUP BY v.k, v.ip
      ORDER BY v.k, min(v.created_at)`
    : await sql`
      WITH v AS (
        SELECT *, lower(trim(invited_to)) AS k FROM visits_asli
        WHERE lower(trim(invited_to)) = ANY(${keys})
      ),
      dur AS (
        SELECT s.k, s.ip, sum(d.m)::int AS durasi
        FROM (SELECT DISTINCT k, ip, session_id FROM v WHERE session_id <> '') s
        JOIN (
          SELECT session_id, max(value) AS m FROM events_asli
          WHERE type = 'duration' AND session_id <> '' GROUP BY 1
        ) d ON d.session_id = s.session_id
        GROUP BY s.k, s.ip
      )
      SELECT v.k, v.ip, count(*)::int AS dibuka,
             count(DISTINCT nullif(v.session_id, ''))::int AS sesi,
             count(DISTINCT v.user_agent)::int AS perangkat_n,
             min(v.created_at) AS pertama, max(v.created_at) AS terakhir,
             (array_agg(v.user_agent ORDER BY v.created_at DESC))[1] AS user_agent,
             (array_agg(v.os_version ORDER BY v.created_at DESC))[1] AS os_version,
             (array_agg(v.device_model ORDER BY v.created_at DESC))[1] AS device_model,
             (array_agg(v.screen ORDER BY v.created_at DESC))[1] AS screen,
             (array_agg(v.city ORDER BY v.created_at DESC))[1] AS city,
             (array_agg(v.region ORDER BY v.created_at DESC))[1] AS region,
             (array_agg(v.country ORDER BY v.created_at DESC))[1] AS country,
             coalesce(max(dur.durasi), 0)::int AS durasi
      FROM v
      LEFT JOIN dur ON dur.k = v.k AND dur.ip IS NOT DISTINCT FROM v.ip
      GROUP BY v.k, v.ip
      ORDER BY v.k, min(v.created_at)`;
  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.k)) map.set(r.k, []);
    map.get(r.k).push(r);
  }
  return map;
}
