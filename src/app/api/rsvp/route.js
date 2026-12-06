// API RSVP: GET = daftar ucapan publik, POST = simpan konfirmasi kehadiran ke Neon.
import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";

// Batas kiriman per perangkat/jaringan agar tidak mudah dispam.
const RATE_LIMIT = 5;
const RATE_WINDOW_MINUTES = 10;

function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diatur");
  return neon(process.env.DATABASE_URL);
}

function hashIp(request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  // Alamat IP tidak disimpan mentah; hanya sidik jarinya untuk pembatas kiriman.
  return createHash("sha256").update("rsvp:" + ip).digest("hex").slice(0, 32);
}

const clean = (v, max) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

export async function GET() {
  try {
    const sql = db();
    const rows = await sql`
      SELECT name, message, created_at
      FROM rsvp
      WHERE message <> ''
      ORDER BY created_at DESC
      LIMIT 200`;
    return Response.json(
      { wishes: rows },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("GET /api/rsvp", err);
    return Response.json({ error: "Gagal memuat ucapan." }, { status: 500 });
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Data tidak valid." }, { status: 400 });
  }

  // Isian jebakan untuk bot: manusia tidak pernah mengisinya.
  if (clean(body.website, 100)) return Response.json({ ok: true });

  const name = clean(body.name, 100);
  const attendance = body.attendance === "yes" ? "yes" : body.attendance === "no" ? "no" : "";
  // Ucapan boleh berisi baris baru; hanya dirapikan ujungnya.
  const message =
    typeof body.message === "string" ? body.message.trim().slice(0, 500) : "";
  const pax =
    attendance === "yes" ? Math.min(5, Math.max(1, Number.parseInt(body.pax, 10) || 1)) : 0;
  const isNasution = body.isNasution === true;
  // Penerima undangan sesuai link (?kepada= / ?to=); bisa berbeda dari nama yang diisi.
  const invitedTo = clean(body.invitedTo, 100);

  if (!name) return Response.json({ error: "Silakan isi nama Anda." }, { status: 400 });
  if (!attendance)
    return Response.json({ error: "Silakan pilih konfirmasi kehadiran." }, { status: 400 });

  try {
    const sql = db();
    const ipHash = hashIp(request);
    const [{ recent }] = await sql`
      SELECT count(*)::int AS recent
      FROM rsvp
      WHERE ip_hash = ${ipHash}
        AND created_at > now() - make_interval(mins => ${RATE_WINDOW_MINUTES})`;
    if (recent >= RATE_LIMIT)
      return Response.json(
        { error: "Terlalu banyak kiriman. Silakan coba lagi beberapa menit lagi." },
        { status: 429 },
      );

    const [row] = await sql`
      INSERT INTO rsvp (name, invited_to, attendance, pax, message, is_nasution, ip_hash)
      VALUES (${name}, ${invitedTo}, ${attendance}, ${pax}, ${message}, ${isNasution}, ${ipHash})
      RETURNING name, message, created_at`;
    return Response.json({ ok: true, wish: row }, { status: 201 });
  } catch (err) {
    console.error("POST /api/rsvp", err);
    return Response.json(
      { error: "Konfirmasi gagal dikirim. Silakan coba lagi." },
      { status: 500 },
    );
  }
}
