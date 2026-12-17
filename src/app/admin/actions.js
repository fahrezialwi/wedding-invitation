"use server";

import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, isLoggedIn, safeEqual, sessionToken } from "@/app/admin/_lib/auth";

const LOGIN_MAX_FAILS = 10;

export async function login(formData) {
  const token = sessionToken();
  const password = String(formData.get("password") || "");
  // Jeda kecil agar tebak-tebakan password lewat banyak percobaan jadi lambat.
  await new Promise((r) => setTimeout(r, 600));
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  const ipHash = createHash("sha256")
    .update("login:" + ip)
    .digest("hex")
    .slice(0, 32);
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

const clean = (v, max) =>
  String(v ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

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
  const message = String(formData.get("message") ?? "")
    .trim()
    .slice(0, 1000);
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

// ===== Rapikan nama penerima di Undangan Terkirim =====
// Kembali ke halaman asal (hanya alamat admin sendiri).
const backTo = (formData) => {
  // Data admin dimuat ulang agar tabel langsung menampilkan hasil gabung/sembunyikan.
  revalidatePath("/admin");
  const v = String(formData.get("kembali") || "");
  return /^\/admin\?[^#\s]*$/.test(v) ? v : "/admin?tab=undangan-terkirim";
};
const keyOf = (v) => clean(v, 100).toLowerCase();

export async function hideSent(formData) {
  const sql = await guard();
  const label = clean(formData.get("nama"), 100);
  if (label)
    await sql`
      INSERT INTO sent_alias (k, label) VALUES (${keyOf(label)}, ${label})
      ON CONFLICT (k) DO UPDATE SET into_k = '', into_label = '', keep = false, created_at = now()`;
  redirect(backTo(formData));
}

export async function mergeSent(formData) {
  const sql = await guard();
  const label = clean(formData.get("nama"), 100);
  let intoLabel = clean(formData.get("into"), 100);
  if (!label || !intoLabel || keyOf(label) === keyOf(intoLabel)) redirect(backTo(formData));
  // Tujuan yang ternyata juga sudah digabung -> pakai tujuan akhirnya (tidak berantai).
  const [target] = await sql`SELECT into_k, into_label FROM sent_alias WHERE k = ${keyOf(intoLabel)}`;
  if (target?.into_k) intoLabel = target.into_label;
  const intoK = keyOf(intoLabel);
  if (intoK === keyOf(label)) redirect(backTo(formData));
  await sql`
    INSERT INTO sent_alias (k, label, into_k, into_label) VALUES (${keyOf(label)}, ${label}, ${intoK}, ${intoLabel})
    ON CONFLICT (k) DO UPDATE SET into_k = EXCLUDED.into_k, into_label = EXCLUDED.into_label, keep = false,
      created_at = now()`;
  // Nama lain yang dulu digabung ke nama ini ikut pindah ke tujuan baru.
  await sql`UPDATE sent_alias SET into_k = ${intoK}, into_label = ${intoLabel} WHERE into_k = ${keyOf(label)}`;
  // Tujuan tidak boleh tetap tersembunyi.
  await sql`DELETE FROM sent_alias WHERE k = ${intoK}`;
  redirect(backTo(formData));
}

// Nama yang tersembunyi otomatis (dikira ketikan setengah jadi) tetap ditampilkan.
export async function keepSent(formData) {
  const sql = await guard();
  const label = clean(formData.get("nama"), 100);
  if (label)
    await sql`
      INSERT INTO sent_alias (k, label, keep) VALUES (${keyOf(label)}, ${label}, true)
      ON CONFLICT (k) DO UPDATE SET into_k = '', into_label = '', keep = true, created_at = now()`;
  redirect(backTo(formData));
}

export async function restoreSent(formData) {
  const sql = await guard();
  const k = keyOf(formData.get("nama"));
  if (k) await sql`DELETE FROM sent_alias WHERE k = ${k}`;
  redirect(backTo(formData));
}

// Beri nama pengirim per pasangan IP + device (device kosong = device di IP itu tidak diketahui);
// nama kosong = hapus nama.
export async function nameSender(formData) {
  const sql = await guard();
  const ip = clean(formData.get("ip"), 64);
  const device = clean(formData.get("device"), 120);
  const nama = clean(formData.get("nama"), 40);
  if (ip && nama)
    await sql`
      INSERT INTO sender_name (ip, device, nama) VALUES (${ip}, ${device}, ${nama})
      ON CONFLICT (ip, device) DO UPDATE SET nama = EXCLUDED.nama, updated_at = now()`;
  else if (ip) await sql`DELETE FROM sender_name WHERE ip = ${ip} AND device = ${device}`;
  redirect(backTo(formData));
}

// Tetapkan pengirim manual untuk satu penerima link (menggantikan tebakan dari IP);
// pengirim kosong = kembali otomatis dari IP.
export async function setSentSender(formData) {
  const sql = await guard();
  const k = keyOf(formData.get("nama"));
  const pengirim = clean(formData.get("pengirim"), 40);
  if (k && pengirim)
    await sql`
      INSERT INTO sent_sender (k, nama) VALUES (${k}, ${pengirim})
      ON CONFLICT (k) DO UPDATE SET nama = EXCLUDED.nama, updated_at = now()`;
  else if (k) await sql`DELETE FROM sent_sender WHERE k = ${k}`;
  redirect(backTo(formData));
}

// Hapus satu RSVP/ucapan (mis. data uji atau kiriman ganda). Ucapan ikut hilang dari undangan.
export async function deleteRsvp(formData) {
  const sql = await guard();
  const id = Number.parseInt(formData.get("id"), 10);
  if (id) await sql`DELETE FROM rsvp WHERE id = ${id}`;
  redirect("/admin?tab=rsvp-ucapan&pesan=dihapus");
}
