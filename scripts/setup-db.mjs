// Membuat tabel RSVP di Neon. Jalankan: node --env-file=.env.local scripts/setup-db.mjs
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL belum diisi (cek .env.local).");
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);

await sql`
  CREATE TABLE IF NOT EXISTS rsvp (
    id          bigserial PRIMARY KEY,
    name        text        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
    attendance  text        NOT NULL CHECK (attendance IN ('yes', 'no')),
    pax         smallint    NOT NULL DEFAULT 0 CHECK (pax BETWEEN 0 AND 5),
    message     text        NOT NULL DEFAULT '' CHECK (char_length(message) <= 1000),
    is_nasution boolean     NOT NULL DEFAULT false,
    ip_hash     text,
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
// Kolom "events" (pilihan acara) tidak dipakai lagi.
await sql`ALTER TABLE rsvp DROP COLUMN IF EXISTS events`;
// Penerima undangan dari link (?kepada= / ?to=), terpisah dari nama yang diisi tamu.
await sql`ALTER TABLE rsvp ADD COLUMN IF NOT EXISTS invited_to text NOT NULL DEFAULT ''`;
await sql`CREATE INDEX IF NOT EXISTS rsvp_created_at_idx ON rsvp (created_at DESC)`;
// Ubah jawaban: saat RSVP dikirim, browser tamu menerima kunci rahasia acak; hanya sidik
// jarinya (edit_token_hash) yang disimpan. Kiriman berikutnya dari browser itu mengubah
// jawaban lama (bukan menambah baru). Isi sebelumnya disimpan di rsvp_history.
// Batas ucapan dinaikkan dari 500 ke 1000 karakter (untuk database yang sudah ada).
await sql`ALTER TABLE rsvp DROP CONSTRAINT IF EXISTS rsvp_message_check`;
await sql`ALTER TABLE rsvp ADD CONSTRAINT rsvp_message_check CHECK (char_length(message) <= 1000)`;
await sql`ALTER TABLE rsvp ADD COLUMN IF NOT EXISTS edit_count integer NOT NULL DEFAULT 0`;
await sql`ALTER TABLE rsvp ADD COLUMN IF NOT EXISTS updated_at timestamptz`;
await sql`ALTER TABLE rsvp ADD COLUMN IF NOT EXISTS edit_token_hash text`;
await sql`
  CREATE TABLE IF NOT EXISTS rsvp_history (
    id          bigserial PRIMARY KEY,
    rsvp_id     bigint      NOT NULL REFERENCES rsvp (id) ON DELETE CASCADE,
    name        text        NOT NULL,
    attendance  text        NOT NULL,
    pax         smallint    NOT NULL DEFAULT 0,
    message     text        NOT NULL DEFAULT '',
    edited_by   text        NOT NULL DEFAULT 'tamu' CHECK (edited_by IN ('tamu', 'admin')),
    ip_hash     text,
    edited_at   timestamptz NOT NULL DEFAULT now()
  )`;
await sql`CREATE INDEX IF NOT EXISTS rsvp_history_rsvp_idx ON rsvp_history (rsvp_id, edited_at DESC)`;
await sql`CREATE INDEX IF NOT EXISTS rsvp_history_ip_idx ON rsvp_history (ip_hash, edited_at DESC)`;
await sql`CREATE INDEX IF NOT EXISTS rsvp_ip_hash_idx ON rsvp (ip_hash, created_at DESC)`;

// Catatan kunjungan: kapan link dibuka, dari IP dan perkiraan lokasi mana.
await sql`
  CREATE TABLE IF NOT EXISTS visits (
    id          bigserial PRIMARY KEY,
    invited_to  text        NOT NULL DEFAULT '',
    ip          text,
    city        text,
    region      text,
    country     text,
    latitude    double precision,
    longitude   double precision,
    user_agent  text        NOT NULL DEFAULT '',
    referrer    text        NOT NULL DEFAULT '',
    url         text        NOT NULL DEFAULT '',
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
// Nama parameter link yang dipakai: "kepada" (keluarga Nasution), "to", atau kosong.
await sql`ALTER TABLE visits ADD COLUMN IF NOT EXISTS param text NOT NULL DEFAULT ''`;
// Penghubung kunjungan dengan klik-klik di pemuatan halaman yang sama.
await sql`ALTER TABLE visits ADD COLUMN IF NOT EXISTS session_id text NOT NULL DEFAULT ''`;
// Rincian perangkat dari halaman: ukuran layar ("393x873@3"), model & versi OS (Client Hints).
await sql`ALTER TABLE visits ADD COLUMN IF NOT EXISTS screen text NOT NULL DEFAULT ''`;
await sql`ALTER TABLE visits ADD COLUMN IF NOT EXISTS device_model text NOT NULL DEFAULT ''`;
await sql`ALTER TABLE visits ADD COLUMN IF NOT EXISTS os_version text NOT NULL DEFAULT ''`;
await sql`CREATE INDEX IF NOT EXISTS visits_created_at_idx ON visits (created_at DESC)`;
await sql`CREATE INDEX IF NOT EXISTS visits_ip_idx ON visits (ip, created_at DESC)`;

// Setiap klik tombol/tautan. invited_to + param = penerima link (jembatan ke visits & rsvp).
await sql`
  CREATE TABLE IF NOT EXISTS clicks (
    id          bigserial PRIMARY KEY,
    invited_to  text        NOT NULL DEFAULT '',
    param       text        NOT NULL DEFAULT '',
    session_id  text        NOT NULL DEFAULT '',
    element_id  text        NOT NULL DEFAULT '',
    label       text        NOT NULL DEFAULT '',
    href        text        NOT NULL DEFAULT '',
    section     text        NOT NULL DEFAULT '',
    ip          text,
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
await sql`CREATE INDEX IF NOT EXISTS clicks_created_at_idx ON clicks (created_at DESC)`;
await sql`CREATE INDEX IF NOT EXISTS clicks_ip_idx ON clicks (ip, created_at DESC)`;
await sql`CREATE INDEX IF NOT EXISTS clicks_invited_to_idx ON clicks (invited_to)`;

// Event lain: section dilihat, lama membaca (detik), musik, dan progres video.
await sql`
  CREATE TABLE IF NOT EXISTS events (
    id          bigserial PRIMARY KEY,
    invited_to  text        NOT NULL DEFAULT '',
    param       text        NOT NULL DEFAULT '',
    session_id  text        NOT NULL DEFAULT '',
    type        text        NOT NULL,
    name        text        NOT NULL,
    value       double precision,
    ip          text,
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
await sql`CREATE INDEX IF NOT EXISTS events_created_at_idx ON events (created_at DESC)`;
await sql`CREATE INDEX IF NOT EXISTS events_ip_idx ON events (ip, created_at DESC)`;
await sql`CREATE INDEX IF NOT EXISTS events_type_idx ON events (type, name)`;

// Daftar tamu: sumber link per tamu dan status "belum buka / sudah buka / sudah RSVP".
// Dicocokkan ke visits/clicks/events/rsvp lewat lower(trim(invited_to)) = lower(trim(name)).
await sql`
  CREATE TABLE IF NOT EXISTS guests (
    id          bigserial PRIMARY KEY,
    name        text        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
    param       text        NOT NULL DEFAULT 'to' CHECK (param IN ('to', 'kepada')),
    phone       text        NOT NULL DEFAULT '',
    grp         text        NOT NULL DEFAULT '',
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
await sql`CREATE UNIQUE INDEX IF NOT EXISTS guests_name_uniq ON guests (lower(trim(name)))`;
// Sapaan di pesan WA, mis. "Irfan Rahmadi dan Keluarga" (nama di link tetap "Irfan Rahmadi").
await sql`ALTER TABLE guests ADD COLUMN IF NOT EXISTS greeting text NOT NULL DEFAULT ''`;

// ===== Jenis kunjungan =====
// Saat link dikirim lewat DM Instagram, server Meta membuka link itu untuk membuat pratinjau
// (memakai browser sungguhan, jadi tercatat). Itu dimanfaatkan sebagai tanda "undangan terkirim".
//   meta   = IP milik Meta (pratinjau Instagram/Facebook)
//   wa     = pratinjau WhatsApp, diambil HP pengirim saat link ditempel (dicatat oleh src/proxy.js)
//   server = server lain di luar Indonesia yang tidak pernah berinteraksi (pemindai link), kecuali
//            IP itu pernah menekan "Buka Undangan" di link yang sama (tamu luar negeri membuka ulang)
//   tamu   = pengunjung asli; yang menekan "Buka Undangan" selalu dihitung asli
const META_NETS = [
  "31.13.24.0/21", "31.13.64.0/18", "45.64.40.0/22", "66.220.144.0/20", "69.63.176.0/20",
  "69.171.224.0/19", "74.119.76.0/22", "102.132.96.0/20", "103.4.96.0/22", "129.134.0.0/16",
  "157.240.0.0/16", "163.70.128.0/17", "173.252.64.0/18", "179.60.192.0/22", "185.60.216.0/22",
  "185.89.216.0/22", "204.15.20.0/22", "2a03:2880::/32",
];
// Dibuat ulang (bukan hanya diganti) agar kolom baru di visits ikut masuk ke view.
await sql`DROP VIEW IF EXISTS visit_kinds CASCADE`;
await sql.query(`
  CREATE OR REPLACE VIEW visit_kinds AS
  SELECT v.*,
    CASE
      WHEN v.user_agent ~* '^WhatsApp/' THEN 'wa'
      WHEN v.session_id <> '' AND EXISTS (
        SELECT 1 FROM clicks c WHERE c.session_id = v.session_id AND c.element_id = 'open-invitation')
        THEN 'tamu'
      WHEN v.ip ~ '^[0-9A-Fa-f:.]+$' AND v.ip::inet <<= ANY (ARRAY[${META_NETS.map((n) => `'${n}'`).join(", ")}]::inet[])
        THEN 'meta'
      WHEN coalesce(v.country, '') <> 'ID' AND NOT EXISTS (
        SELECT 1 FROM clicks c WHERE c.session_id = v.session_id AND v.session_id <> '')
        -- Pengecualian: IP yang sama pernah menekan "Buka Undangan" di link yang sama = tamu di luar
        -- negeri yang membuka ulang tanpa klik, bukan pemindai link.
        AND NOT EXISTS (
          SELECT 1 FROM visits t JOIN clicks c ON c.session_id = t.session_id AND c.element_id = 'open-invitation'
          WHERE t.ip = v.ip AND t.session_id <> '' AND lower(trim(t.invited_to)) = lower(trim(v.invited_to)))
        THEN 'server'
      ELSE 'tamu'
    END AS kind
  FROM visits v`);
// Hanya kunjungan/klik/aktivitas tamu asli (untuk rangkuman dan statistik).
await sql`CREATE OR REPLACE VIEW visits_asli AS SELECT * FROM visit_kinds WHERE kind = 'tamu'`;
await sql`
  CREATE OR REPLACE VIEW clicks_asli AS
  SELECT * FROM clicks c
  WHERE c.session_id = '' OR NOT EXISTS (
    SELECT 1 FROM visit_kinds v WHERE v.session_id = c.session_id AND v.kind <> 'tamu')`;
await sql`
  CREATE OR REPLACE VIEW events_asli AS
  SELECT * FROM events e
  WHERE e.session_id = '' OR NOT EXISTS (
    SELECT 1 FROM visit_kinds v WHERE v.session_id = e.session_id AND v.kind <> 'tamu')`;
// Ketikan setengah jadi: WhatsApp membuat pratinjau link sambil nama diketik ("B", "Ba", "Bapak E", ...).
// Nama dianggap ketikan setengah jadi bila: hanya punya pratinjau WhatsApp, tidak pernah dibuka tamu,
// tidak ada RSVP-nya, dan salah satu dari:
//   1. awalan nama lain yang tercatat dalam 10 menit (dibandingkan per pratinjau, jadi ketikan saat
//      menghapus nama lama, mis. "Fikri da" dari "Fikri dan Keluarga", juga tertangkap);
//   2. diikuti pratinjau lain dari IP yang sama dalam 30 detik dengan 4 huruf awal yang sama
//      (nama diedit di tengah, mis. "Barnabas Tambun" -> "Barnabas JaTambun" -> "Barnabas Jamot Tambun",
//      atau "Wahyu dan" -> "Wahyu Wicaksana"), atau dalam 5 detik dengan huruf awal yang sama (salah ketik
//      cepat, mis. "Fkri" -> "Fikri"); pratinjau hapus mundur sesudahnya tidak dihitung.
await sql`
  CREATE OR REPLACE VIEW sent_auto_hidden AS
  WITH v AS (
    SELECT lower(trim(invited_to)) AS k, invited_to AS label, created_at AS t, ip, kind
    FROM visit_kinds WHERE invited_to <> ''
  ),
  g AS (
    SELECT k, max(label) AS label, min(t) AS t, bool_and(kind = 'wa') AS only_wa FROM v GROUP BY k
  ),
  c AS (
    SELECT a.k, b.k AS bk, b.label AS blabel, 1 AS prio
    FROM v a JOIN v b ON b.k <> a.k AND left(b.k, length(a.k)) = a.k
      AND abs(extract(epoch FROM b.t - a.t)) < 600
    WHERE a.kind = 'wa'
    UNION ALL
    SELECT a.k, b.k, b.label, 2
    FROM v a JOIN v b ON b.k <> a.k AND b.kind = 'wa' AND b.ip = a.ip
      AND b.t > a.t AND b.t - a.t < interval '30 seconds'
      AND left(b.k, 1) = left(a.k, 1)
      AND ((length(a.k) >= 4 AND left(b.k, 4) = left(a.k, 4)) OR b.t - a.t < interval '5 seconds')
      -- Bukan hapus mundur sesudah nama selesai (mis. "Zulkipli" -> "Zulkipl"): itu bukan edit nama.
      AND left(a.k, length(b.k)) <> b.k
    WHERE a.kind = 'wa'
  ),
  h AS (
    SELECT g.* FROM g
    WHERE g.only_wa
      AND EXISTS (SELECT 1 FROM c WHERE c.k = g.k)
      AND NOT EXISTS (SELECT 1 FROM rsvp r WHERE r.invited_to <> '' AND lower(trim(r.invited_to)) = g.k)
  )
  SELECT h.k, h.label, h.t,
    -- Nama lengkap yang dimaksud: utamakan yang tidak ikut tersembunyi, lalu awalan, lalu terpanjang.
    (SELECT c.blabel FROM c WHERE c.k = h.k
      ORDER BY (c.bk IN (SELECT k FROM h)), c.prio, length(c.bk) DESC LIMIT 1) AS lengkap
  FROM h`;
await sql`CREATE INDEX IF NOT EXISTS clicks_session_idx ON clicks (session_id)`;
await sql`CREATE INDEX IF NOT EXISTS events_session_idx ON events (session_id)`;
await sql`CREATE INDEX IF NOT EXISTS visits_session_idx ON visits (session_id)`;

// Nama penerima link yang dirapikan di Undangan Terkirim (mis. salah ketik saat membuat link).
//   into_k kosong  = disembunyikan dari daftar
//   into_k terisi  = digabung ke penerima lain (kunjungannya ikut dihitung ke sana)
await sql`
  CREATE TABLE IF NOT EXISTS sent_alias (
    k           text        PRIMARY KEY,
    label       text        NOT NULL,
    into_k      text        NOT NULL DEFAULT '',
    into_label  text        NOT NULL DEFAULT '',
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
// keep = tetap tampilkan nama yang sebenarnya akan disembunyikan otomatis (ketikan setengah jadi).
await sql`ALTER TABLE sent_alias ADD COLUMN IF NOT EXISTS keep boolean NOT NULL DEFAULT false`;

// Nama pengirim undangan per pasangan IP + device (diisi di Undangan Terkirim),
// mis. 103.136.57.139 + "iPhone · iOS 18.7" -> "Pipit". device "" = device di IP itu tidak diketahui.
await sql`
  CREATE TABLE IF NOT EXISTS sender_name (
    ip          text        NOT NULL,
    device      text        NOT NULL DEFAULT '',
    nama        text        NOT NULL,
    updated_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (ip, device)
  )`;

// Pengirim manual per penerima link (menggantikan tebakan dari IP saat satu IP dipakai bersama).
await sql`
  CREATE TABLE IF NOT EXISTS sent_sender (
    k           text        PRIMARY KEY,
    nama        text        NOT NULL,
    updated_at  timestamptz NOT NULL DEFAULT now()
  )`;

// Percobaan login admin yang salah (untuk mengunci sementara tebak-tebakan password).
await sql`
  CREATE TABLE IF NOT EXISTS admin_login_fails (
    id          bigserial PRIMARY KEY,
    ip_hash     text        NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
await sql`CREATE INDEX IF NOT EXISTS admin_login_fails_idx ON admin_login_fails (ip_hash, created_at DESC)`;
await sql`DELETE FROM admin_login_fails WHERE created_at < now() - interval '1 day'`;

// Tabel catat manual tidak dipakai lagi.
await sql`DROP TABLE IF EXISTS sent_manual`;

const [{ count }] = await sql`SELECT count(*)::int AS count FROM rsvp`;
console.log(`Tabel rsvp siap. Jumlah baris saat ini: ${count}`);
