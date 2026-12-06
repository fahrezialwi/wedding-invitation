// API klik: mencatat setiap tombol/tautan yang diklik tamu, beserta penerima link (?kepada= / ?to=).
import { neon } from "@neondatabase/serverless";
import { isBot } from "../../../lib/track-server";

// Batas catatan per IP agar tabel tidak dibanjiri.
const RATE_LIMIT = 300;
const RATE_WINDOW_MINUTES = 10;

const clean = (v, max) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {}
  if (isBot(request)) return new Response(null, { status: 204 });

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    null;
  const elementId = clean(body.elementId, 80);
  const label = clean(body.label, 120);
  if (!elementId && !label) return new Response(null, { status: 204 });

  try {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diatur");
    const sql = neon(process.env.DATABASE_URL);

    if (ip) {
      const [{ recent }] = await sql`
        SELECT count(*)::int AS recent
        FROM clicks
        WHERE ip = ${ip}
          AND created_at > now() - make_interval(mins => ${RATE_WINDOW_MINUTES})`;
      if (recent >= RATE_LIMIT) return new Response(null, { status: 204 });
    }

    await sql`
      INSERT INTO clicks (invited_to, param, session_id, element_id, label, href, section, ip)
      VALUES (
        ${clean(body.invitedTo, 100)},
        ${body.param === "kepada" || body.param === "to" ? body.param : ""},
        ${clean(body.sessionId, 64)},
        ${elementId},
        ${label},
        ${clean(body.href, 500)},
        ${clean(body.section, 80)},
        ${ip}
      )`;
    return new Response(null, { status: 204 });
  } catch (err) {
    console.error("POST /api/click", err);
    return new Response(null, { status: 204 });
  }
}
