"use server";

import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, isLoggedIn, safeEqual, sessionToken } from "./auth";

const LOGIN_MAX_FAILS = 10;

export async function login(formData) {
  const token = sessionToken();
  const password = String(formData.get("password") || "");
  // Jeda kecil agar tebak-tebakan password lewat banyak percobaan jadi lambat.
  await new Promise((r) => setTimeout(r, 600));
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  const ipHash = createHash("sha256").update("login:" + ip).digest("hex").slice(0, 32);
  const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
  // Setelah 10 kali salah dalam 15 menit dari IP yang sama, login dikunci sementara.
  if (sql) {
    const [{ fails }] = await sql`
      SELECT count(*)::int AS fails FROM admin_login_fails
      WHERE ip_hash = ${ipHash} AND created_at > now() - interval '15 minutes'`;
    if (fails >= LOGIN_MAX_FAILS) redirect("/admin?salah=kunci");
  }
  if (!token || !safeEqual(password, process.env.ADMIN_PASSWORD)) {
    if (sql) await sql`INSERT INTO admin_login_fails (ip_hash) VALUES (${ipHash})`;
    redirect("/admin?salah=1");
  }
  if (sql) await sql`DELETE FROM admin_login_fails WHERE ip_hash = ${ipHash}`;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
  redirect("/admin");
}

/* ===== Aksi admin ===== */

const clean = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

async function guard() {
  // Server action bisa dipanggil langsung; selalu periksa sesi admin di sini.
  if (!(await isLoggedIn())) redirect("/admin");
  return neon(process.env.DATABASE_URL);
}

// Edit RSVP dari admin (mis. tamu minta dibetulkan). Isi sebelumnya disimpan di riwayat.
export async function updateRsvp(formData) {
  const sql = await guard();
  const id = Number.parseInt(formData.get("id"), 10);
  const name = clean(formData.get("name"), 100);
  const attendance = formData.get("attendance") === "no" ? "no" : "yes";
  const pax = attendance === "yes" ? Math.min(5, Math.max(1, Number.parseInt(formData.get("pax"), 10) || 1)) : 0;
  const message = String(formData.get("message") ?? "").trim().slice(0, 500);
  // Nama di link undangan yang dipakai tamu (untuk menghubungkan RSVP ke daftar Undangan Terkirim).
  const invitedTo = clean(formData.get("invited_to"), 100);
  if (!id || !name) redirect(`/admin?tab=rsvp-ucapan&edit=${id || ""}&pesan=kurang#edit`);
  const [prev] = await sql`SELECT name, attendance, pax, message, invited_to FROM rsvp WHERE id = ${id}`;
  // Menghubungkan ke penerima link bukan perubahan jawaban tamu: tidak dicatat di riwayat edit.
  if (prev && prev.invited_to !== invitedTo) {
    await sql`UPDATE rsvp SET invited_to = ${invitedTo} WHERE id = ${id}`;
  }
  const same =
    prev && prev.name === name && prev.attendance === attendance && prev.pax === pax && prev.message === message;
  if (prev && !same) {
    await sql`
      WITH old AS (SELECT * FROM rsvp WHERE id = ${id} FOR UPDATE),
      h AS (
        INSERT INTO rsvp_history (rsvp_id, name, attendance, pax, message, edited_by)
        SELECT id, name, attendance, pax, message, 'admin' FROM old
      )
      UPDATE rsvp r
      SET name = ${name}, attendance = ${attendance}, pax = ${pax}, message = ${message},
          edit_count = r.edit_count + 1, updated_at = now()
      FROM old WHERE r.id = old.id`;
  }
  redirect("/admin?tab=rsvp-ucapan&pesan=diubah");
}

// Catat manual undangan yang sudah dikirim (mis. sebelum pelacakan terpasang).
// Satu nama per baris, persis seperti nama di link (?to=...). Nama yang sudah ada diperbarui.
export async function addSent(formData) {
  const sql = await guard();
  const via = ["wa", "ig", "lain"].includes(formData.get("via")) ? formData.get("via") : "wa";
  const raw = String(formData.get("tanggal") || "");
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const seen = new Set();
  const names = String(formData.get("names") || "")
    .split(/\r?\n/)
    .map((n) => clean(n, 100))
    .filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()))
    .slice(0, 500);
  if (!names.length) redirect("/admin?tab=undangan-terkirim&pesan=kosong#catat");
  await sql`
    INSERT INTO sent_manual (invited_to, via, sent_on)
    SELECT n, ${via}, ${date}::date FROM unnest(${names}::text[]) AS n
    ON CONFLICT ((lower(trim(invited_to)))) DO UPDATE SET via = EXCLUDED.via, sent_on = EXCLUDED.sent_on`;
  redirect(`/admin?tab=undangan-terkirim&pesan=dicatat-${names.length}`);
}

export async function deleteSent(formData) {
  const sql = await guard();
  const id = Number.parseInt(formData.get("id"), 10);
  if (id) await sql`DELETE FROM sent_manual WHERE id = ${id}`;
  redirect("/admin?tab=undangan-terkirim&pesan=catatan-dihapus");
}

// Hapus satu RSVP/ucapan (mis. data uji atau kiriman ganda). Ucapan ikut hilang dari undangan.
export async function deleteRsvp(formData) {
  const sql = await guard();
  const id = Number.parseInt(formData.get("id"), 10);
  if (id) await sql`DELETE FROM rsvp WHERE id = ${id}`;
  redirect("/admin?tab=rsvp-ucapan&pesan=dihapus");
}
