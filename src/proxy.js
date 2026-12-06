// Mencatat pratinjau link WhatsApp sebagai tanda "undangan sudah disiapkan/dikirim lewat WA".
// WhatsApp membuat pratinjau di HP pengirim (bukan di server, karena pesan terenkripsi):
// saat link ditempel di chat, HP itu mengambil halaman dengan user-agent "WhatsApp/2.x ...".
// Akses itu tidak menjalankan JavaScript, jadi tidak tercatat oleh pelacak di halaman.
// Peramban tamu sungguhan selalu berawalan "Mozilla/", jadi tidak ikut tercatat di sini.
import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";

const WA_PREVIEW = /^WhatsApp\//i;
const clean = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const geo = (request, name, max = 100) => {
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

async function logWaPreview(request) {
  if (!process.env.DATABASE_URL) return;
  const url = request.nextUrl;
  const q = url.searchParams;
  const invitedTo = clean(q.get("kepada") || q.get("to") || "", 100);
  const param = q.has("kepada") ? "kepada" : q.has("to") ? "to" : "";
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || null;
  const ua = clean(request.headers.get("user-agent"), 400);
  try {
    const sql = neon(process.env.DATABASE_URL);
    // WhatsApp bisa mengambil halaman lebih dari sekali untuk satu pratinjau: cukup catat sekali.
    // Batas per IP juga mencegah spam dengan user-agent palsu dan nama link berbeda-beda.
    const [{ same, total }] = await sql`
      SELECT count(*) FILTER (WHERE lower(trim(invited_to)) = lower(${invitedTo}))::int AS same,
             count(*)::int AS total
      FROM visits
      WHERE user_agent ~* '^WhatsApp/'
        AND ip IS NOT DISTINCT FROM ${ip}
        AND created_at > now() - interval '10 minutes'`;
    if (same > 0 || total >= 30) return;
    await sql`
      INSERT INTO visits
        (invited_to, param, session_id, ip, city, region, country, latitude, longitude, user_agent, referrer, url)
      VALUES (
        ${invitedTo}, ${param}, '', ${ip},
        ${geo(request, "x-vercel-ip-city")},
        ${geo(request, "x-vercel-ip-country-region")},
        ${geo(request, "x-vercel-ip-country", 10)},
        ${coord(request.headers.get("x-vercel-ip-latitude"))},
        ${coord(request.headers.get("x-vercel-ip-longitude"))},
        ${ua}, '', ${clean(url.pathname + url.search, 500)}
      )`;
  } catch (err) {
    console.error("proxy: pratinjau WA", err);
  }
}

export function proxy(request, event) {
  const ua = request.headers.get("user-agent") || "";
  if (WA_PREVIEW.test(ua) && (request.method === "GET" || request.method === "HEAD")) {
    event.waitUntil(logWaPreview(request));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/"],
};
