// Query bersama untuk halaman admin dan ekspor CSV.
// Kunci penghubung antar tabel: lower(trim(invited_to)) = lower(trim(guests.name)).

export const LIMIT = 1000;
// Baris per halaman untuk tabel riwayat di admin.
export const PAGE_SIZE = 50;

// Filter dari query string: q (teks), dari & sampai (tanggal WIB, YYYY-MM-DD).
export function readFilters(params = {}) {
  const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : null);
  return {
    q: String(params.q || "").trim().slice(0, 100),
    from: date(params.dari),
    to: date(params.sampai),
    status: ["belum", "dibuka", "rsvp"].includes(params.status) ? params.status : "",
  };
}

const like = (q) => `%${q.replace(/[\\%_]/g, (m) => "\\" + m)}%`;

export function fetchRsvp(sql, f, limit = LIMIT, offset = 0) {
  return sql`
    SELECT *, count(*) OVER()::int AS _total FROM rsvp
    WHERE (${f.q} = '' OR name ILIKE ${like(f.q)} OR invited_to ILIKE ${like(f.q)} OR message ILIKE ${like(f.q)})
      AND (${f.from}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date >= ${f.from}::date)
      AND (${f.to}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date <= ${f.to}::date)
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}`;
}

export function fetchVisits(sql, f, limit = LIMIT, offset = 0) {
  return sql`
    SELECT *, count(*) OVER()::int AS _total FROM visits
    WHERE (${f.q} = '' OR invited_to ILIKE ${like(f.q)} OR ip ILIKE ${like(f.q)}
           OR city ILIKE ${like(f.q)} OR region ILIKE ${like(f.q)} OR user_agent ILIKE ${like(f.q)})
      AND (${f.from}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date >= ${f.from}::date)
      AND (${f.to}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date <= ${f.to}::date)
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}`;
}

export function fetchClicks(sql, f, limit = LIMIT, offset = 0) {
  return sql`
    SELECT *, count(*) OVER()::int AS _total FROM clicks
    WHERE (${f.q} = '' OR invited_to ILIKE ${like(f.q)} OR label ILIKE ${like(f.q)}
           OR element_id ILIKE ${like(f.q)} OR section ILIKE ${like(f.q)} OR href ILIKE ${like(f.q)})
      AND (${f.from}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date >= ${f.from}::date)
      AND (${f.to}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date <= ${f.to}::date)
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}`;
}

export function fetchEvents(sql, f, limit = LIMIT, offset = 0) {
  return sql`
    SELECT *, count(*) OVER()::int AS _total FROM events
    WHERE (${f.q} = '' OR invited_to ILIKE ${like(f.q)} OR type ILIKE ${like(f.q)} OR name ILIKE ${like(f.q)})
      AND (${f.from}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date >= ${f.from}::date)
      AND (${f.to}::date IS NULL OR (created_at AT TIME ZONE 'Asia/Jakarta')::date <= ${f.to}::date)
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}`;
}

// Daftar tamu beserta status: belum dibuka / sudah dibuka / sudah RSVP.
export async function fetchGuests(sql, f) {
  const rows = await sql`
    SELECT g.*,
           coalesce(v.dibuka, 0) AS dibuka,
           coalesce(v.sesi, 0) AS sesi,
           v.pertama, v.terakhir,
           coalesce(c.klik, 0) AS klik,
           coalesce(d.durasi, 0) AS durasi,
           r.name AS rsvp_name, r.attendance, r.pax, r.message, r.created_at AS rsvp_at
    FROM guests g
    LEFT JOIN (
      SELECT lower(trim(invited_to)) AS k, count(*)::int AS dibuka,
             count(DISTINCT nullif(session_id, ''))::int AS sesi,
             min(created_at) AS pertama, max(created_at) AS terakhir
      FROM visits WHERE invited_to <> '' GROUP BY 1
    ) v ON v.k = lower(trim(g.name))
    LEFT JOIN (
      SELECT lower(trim(invited_to)) AS k, count(*)::int AS klik
      FROM clicks WHERE invited_to <> '' GROUP BY 1
    ) c ON c.k = lower(trim(g.name))
    LEFT JOIN (
      SELECT k, sum(m)::int AS durasi FROM (
        SELECT lower(trim(invited_to)) AS k, session_id, max(value) AS m
        FROM events WHERE type = 'duration' AND invited_to <> '' GROUP BY 1, 2
      ) x GROUP BY k
    ) d ON d.k = lower(trim(g.name))
    LEFT JOIN (
      SELECT DISTINCT ON (lower(trim(invited_to))) lower(trim(invited_to)) AS k,
             name, attendance, pax, message, created_at
      FROM rsvp WHERE invited_to <> ''
      ORDER BY lower(trim(invited_to)), created_at DESC
    ) r ON r.k = lower(trim(g.name))
    WHERE (${f.q} = '' OR g.name ILIKE ${like(f.q)} OR g.greeting ILIKE ${like(f.q)} OR g.phone ILIKE ${like(f.q)})
    ORDER BY g.created_at DESC, g.id DESC`;
  const withStatus = rows.map((g) => ({
    ...g,
    status: g.attendance ? "rsvp" : g.dibuka ? "dibuka" : "belum",
  }));
  return f.status ? withStatus.filter((g) => g.status === f.status) : withStatus;
}
