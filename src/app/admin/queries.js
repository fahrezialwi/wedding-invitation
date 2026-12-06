// Query bersama untuk halaman admin dan ekspor CSV.
// Kunci penghubung antar tabel: lower(trim(invited_to)).

export const LIMIT = 1000;
// Baris per halaman bawaan untuk tabel di admin (bisa diganti 10/25/50 lewat ?per=).
export const PAGE_SIZE = 25;

// Filter dari query string: q (teks), dari & sampai (tanggal WIB, YYYY-MM-DD).
export function readFilters(params = {}) {
  const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : null);
  return {
    q: String(params.q || "").trim().slice(0, 100),
    from: date(params.dari),
    to: date(params.sampai),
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
