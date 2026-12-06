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
    message     text        NOT NULL DEFAULT '' CHECK (char_length(message) <= 500),
    is_nasution boolean     NOT NULL DEFAULT false,
    ip_hash     text,
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
// Kolom "events" (pilihan acara) tidak dipakai lagi.
await sql`ALTER TABLE rsvp DROP COLUMN IF EXISTS events`;
// Penerima undangan dari link (?kepada= / ?to=), terpisah dari nama yang diisi tamu.
await sql`ALTER TABLE rsvp ADD COLUMN IF NOT EXISTS invited_to text NOT NULL DEFAULT ''`;
await sql`CREATE INDEX IF NOT EXISTS rsvp_created_at_idx ON rsvp (created_at DESC)`;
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

const [{ count }] = await sql`SELECT count(*)::int AS count FROM rsvp`;
console.log(`Tabel rsvp siap. Jumlah baris saat ini: ${count}`);
