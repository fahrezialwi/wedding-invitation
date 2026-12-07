// API RSVP: GET = daftar ucapan publik, POST = simpan konfirmasi kehadiran ke Neon.
import { createHash, randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import wedding from "../../../config/wedding.json";
import { isRsvpOpen, rsvpDeadlineLabel } from "../../../lib/rsvp-deadline";

// Batas kiriman per IP agar tidak mudah dispam. Dibuat longgar karena banyak tamu dari
// operator seluler yang sama bisa berbagi satu IP publik (CGNAT).
const RATE_LIMIT = 20;
const RATE_WINDOW_MINUTES = 10;
const DAILY_LIMIT = 60;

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

// Notifikasi Telegram setiap ada RSVP baru (opsional: isi TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID).
async function notifyTelegram(r) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chats = (process.env.TELEGRAM_CHAT_ID || "").split(",").map((v) => v.trim()).filter(Boolean);
  if (!token || !chats.length) return;
  const label = r.updated ? "✏️ RSVP diubah" : "RSVP";
  const lines = [
    r.attendance === "yes"
      ? `${r.updated ? label : `✅ ${label}`}: ${r.name} — hadir (${r.pax} orang)`
      : `${r.updated ? label : `❌ ${label}`}: ${r.name} — tidak hadir`,
    r.invitedTo ? `Link untuk: ${r.invitedTo}${r.isNasution ? " (kepada)" : ""}` : "Link tanpa nama penerima",
    r.message ? `\n💬 ${r.message}` : "",
  ].filter(Boolean);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    await Promise.all(
      chats.map((chat_id) =>
        fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id, text: lines.join("\n"), disable_web_page_preview: true }),
          signal: controller.signal,
        }),
      ),
    );
  } catch (err) {
    console.error("Telegram", err);
  } finally {
    clearTimeout(timer);
  }
}

// Kunci ubah jawaban: acak, dikirim ke browser tamu; database hanya menyimpan hash-nya.
const tokenHash = (t) => createHash("sha256").update("rsvp-edit:" + t).digest("hex");

const clean = (v, max) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

// GET /api/rsvp?limit=20&before=<waktu ISO>
// Ucapan dimuat bertahap (lazy load): "before" = waktu ucapan terakhir yang sudah tampil,
// sehingga ucapan baru yang masuk di tengah jalan tidak membuat daftar dobel/terlewat.
export async function GET(request) {
  const url = new URL(request.url);
  const limit = Math.min(50, Math.max(1, Number.parseInt(url.searchParams.get("limit"), 10) || 20));
  const beforeRaw = url.searchParams.get("before");
  const before = beforeRaw && !Number.isNaN(Date.parse(beforeRaw)) ? new Date(beforeRaw).toISOString() : null;
  try {
    const sql = db();
    // Ambil satu lebih banyak untuk tahu masih ada ucapan berikutnya atau tidak.
    const [rows, [{ total }]] = await Promise.all([
      sql`
        SELECT name, message, attendance, created_at
        FROM rsvp
        WHERE (${before}::timestamptz IS NULL OR created_at < ${before}::timestamptz)
        ORDER BY created_at DESC
        LIMIT ${limit + 1}`,
      sql`SELECT count(*)::int AS total FROM rsvp`,
    ]);
    return Response.json(
      { wishes: rows.slice(0, limit), hasMore: rows.length > limit, total },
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

  // Setelah batas waktu, RSVP baru maupun ubah jawaban ditolak (mencegah spam setelah acara).
  if (!isRsvpOpen(wedding.rsvpDeadline))
    return Response.json(
      { error: `Konfirmasi kehadiran sudah ditutup pada ${rsvpDeadlineLabel(wedding.rsvpDeadline)}. Terima kasih.` },
      { status: 403 },
    );

  const name = clean(body.name, 100);
  const attendance = body.attendance === "yes" ? "yes" : body.attendance === "no" ? "no" : "";
  // Ucapan wajib diisi; boleh berisi baris baru, hanya dirapikan ujungnya.
  const message =
    typeof body.message === "string" ? body.message.trim().slice(0, 500) : "";
  const pax =
    attendance === "yes" ? Math.min(5, Math.max(1, Number.parseInt(body.pax, 10) || 1)) : 0;
  const isNasution = body.isNasution === true;
  // Penerima undangan sesuai link (?kepada= / ?to=); bisa berbeda dari nama yang diisi.
  const invitedTo = clean(body.invitedTo, 100);

  if (!name) return Response.json({ error: "Silakan isi nama Anda." }, { status: 400 });
  if (!message) return Response.json({ error: "Silakan tuliskan doa & ucapan Anda." }, { status: 400 });
  if (!attendance)
    return Response.json({ error: "Silakan pilih konfirmasi kehadiran." }, { status: 400 });

  try {
    const sql = db();
    const ipHash = hashIp(request);
    // Kiriman baru dan perubahan jawaban sama-sama dihitung untuk pembatas kiriman.
    const [{ recent, daily }] = await sql`
      WITH a AS (
        SELECT created_at AS t FROM rsvp WHERE ip_hash = ${ipHash} AND created_at > now() - interval '1 day'
        UNION ALL
        SELECT edited_at FROM rsvp_history WHERE ip_hash = ${ipHash} AND edited_at > now() - interval '1 day'
      )
      SELECT count(*) FILTER (WHERE t > now() - make_interval(mins => ${RATE_WINDOW_MINUTES}))::int AS recent,
             count(*)::int AS daily
      FROM a`;
    if (recent >= RATE_LIMIT || daily >= DAILY_LIMIT)
      return Response.json(
        { error: "Terlalu banyak kiriman. Silakan coba lagi beberapa menit lagi." },
        { status: 429 },
      );

    // Browser ini sudah pernah mengirim (memegang kunci yang cocok): ubah jawaban lama.
    const editId = Number.parseInt(body.editId, 10);
    const editToken = typeof body.editToken === "string" ? body.editToken.slice(0, 100) : "";
    const [prev] =
      editId && editToken.length >= 20
        ? await sql`
            SELECT id, name, attendance, pax, message FROM rsvp
            WHERE id = ${editId} AND edit_token_hash = ${tokenHash(editToken)}`
        : [];
    if (prev) {
      const same =
        prev.name === name && prev.attendance === attendance && prev.pax === pax && prev.message === message;
      const [row] = same
        ? await sql`SELECT name, message, attendance, created_at FROM rsvp WHERE id = ${prev.id}`
        : await sql`
            WITH old AS (SELECT * FROM rsvp WHERE id = ${prev.id} FOR UPDATE),
            h AS (
              INSERT INTO rsvp_history (rsvp_id, name, attendance, pax, message, edited_by, ip_hash)
              SELECT id, name, attendance, pax, message, 'tamu', ${ipHash} FROM old
            )
            UPDATE rsvp r
            SET name = ${name}, attendance = ${attendance}, pax = ${pax}, message = ${message},
                is_nasution = ${isNasution}, edit_count = r.edit_count + 1, updated_at = now()
            FROM old WHERE r.id = old.id
            RETURNING r.name, r.message, r.attendance, r.created_at`;
      if (!same) await notifyTelegram({ name, attendance, pax, message, invitedTo, isNasution, updated: true });
      return Response.json({ ok: true, wish: row, updated: true, editId: prev.id, editToken });
    }

    const newToken = randomBytes(24).toString("base64url");
    const [row] = await sql`
      INSERT INTO rsvp (name, invited_to, attendance, pax, message, is_nasution, ip_hash, edit_token_hash)
      VALUES (${name}, ${invitedTo}, ${attendance}, ${pax}, ${message}, ${isNasution}, ${ipHash}, ${tokenHash(newToken)})
      RETURNING id, name, message, attendance, created_at`;
    await notifyTelegram({ name, attendance, pax, message, invitedTo, isNasution });
    const { id, ...wish } = row;
    return Response.json({ ok: true, wish, editId: id, editToken: newToken }, { status: 201 });
  } catch (err) {
    console.error("POST /api/rsvp", err);
    return Response.json(
      { error: "Konfirmasi gagal dikirim. Silakan coba lagi." },
      { status: 500 },
    );
  }
}
