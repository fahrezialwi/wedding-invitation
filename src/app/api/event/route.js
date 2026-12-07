// API event: section yang dilihat, lama membaca, musik, progres video, dan foto galeri yang dibuka — per penerima link.
import { neon } from "@neondatabase/serverless";
import { clean, clientIp, isBot, param } from "../../../lib/track-server";

const TYPES = new Set(["section", "duration", "music", "video", "galeri", "perf"]);
const RATE_LIMIT = 300;
const RATE_WINDOW_MINUTES = 10;

export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {}

  const type = clean(body.type, 20);
  const name = clean(body.name, 80);
  if (!TYPES.has(type) || !name || isBot(request)) return new Response(null, { status: 204 });
  const value = Number.isFinite(Number(body.value)) && body.value !== null ? Number(body.value) : null;
  const ip = clientIp(request);

  try {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diatur");
    const sql = neon(process.env.DATABASE_URL);

    if (ip) {
      const [{ recent }] = await sql`
        SELECT count(*)::int AS recent
        FROM events
        WHERE ip = ${ip}
          AND created_at > now() - make_interval(mins => ${RATE_WINDOW_MINUTES})`;
      if (recent >= RATE_LIMIT) return new Response(null, { status: 204 });
    }

    await sql`
      INSERT INTO events (invited_to, param, session_id, type, name, value, ip)
      VALUES (
        ${clean(body.invitedTo, 100)},
        ${param(body.param)},
        ${clean(body.sessionId, 64)},
        ${type},
        ${name},
        ${value},
        ${ip}
      )`;
    return new Response(null, { status: 204 });
  } catch (err) {
    console.error("POST /api/event", err);
    return new Response(null, { status: 204 });
  }
}
