// API kunjungan: mencatat kapan link undangan dibuka, dari IP dan lokasi mana.
// Lokasi diambil dari header geolokasi Vercel (perkiraan berdasarkan IP, bukan GPS).
import { neon } from "@neondatabase/serverless";
import { isBot } from "../../../lib/track-server";

// Batas catatan per IP agar tabel tidak dibanjiri (mis. muat ulang berkali-kali).
const RATE_LIMIT = 30;
const RATE_WINDOW_MINUTES = 10;

const clean = (v, max) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

// Header kota/wilayah dari Vercel di-encode URL (mis. "Banjarnegara%20Regency").
const header = (request, name, max = 100) => {
  const v = request.headers.get(name);
  if (!v) return null;
  try {
    return clean(decodeURIComponent(v), max) || null;
  } catch {
    return clean(v, max) || null;
  }
};

const coord = (v) => {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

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

  try {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diatur");
    const sql = neon(process.env.DATABASE_URL);

    if (ip) {
      const [{ recent }] = await sql`
        SELECT count(*)::int AS recent
        FROM visits
        WHERE ip = ${ip}
          AND created_at > now() - make_interval(mins => ${RATE_WINDOW_MINUTES})`;
      if (recent >= RATE_LIMIT) return new Response(null, { status: 204 });
    }

    await sql`
      INSERT INTO visits
        (invited_to, param, session_id, ip, city, region, country, latitude, longitude, user_agent, referrer, url,
         screen, device_model, os_version)
      VALUES (
        ${clean(body.invitedTo, 100)},
        ${body.param === "kepada" || body.param === "to" ? body.param : ""},
        ${clean(body.sessionId, 64)},
        ${ip},
        ${header(request, "x-vercel-ip-city")},
        ${header(request, "x-vercel-ip-country-region")},
        ${header(request, "x-vercel-ip-country", 10)},
        ${coord(request.headers.get("x-vercel-ip-latitude"))},
        ${coord(request.headers.get("x-vercel-ip-longitude"))},
        ${clean(request.headers.get("user-agent"), 400)},
        ${clean(body.referrer, 400)},
        ${clean(body.url, 500)},
        ${/^\d{2,5}x\d{2,5}@[\d.]{1,5}$/.test(body.screen || "") ? body.screen : ""},
        ${clean(body.model, 60)},
        ${clean(body.osVersion, 30)}
      )`;
    return new Response(null, { status: 204 });
  } catch (err) {
    console.error("POST /api/visit", err);
    return new Response(null, { status: 204 });
  }
}
