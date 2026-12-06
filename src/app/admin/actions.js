"use server";

import { neon } from "@neondatabase/serverless";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, isLoggedIn, safeEqual, sessionToken } from "./auth";

export async function login(formData) {
  const token = sessionToken();
  const password = String(formData.get("password") || "");
  // Jeda kecil agar tebak-tebakan password lewat banyak percobaan jadi lambat.
  await new Promise((r) => setTimeout(r, 600));
  if (!token || !safeEqual(password, process.env.ADMIN_PASSWORD)) {
    redirect("/admin?salah=1");
  }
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

/* ===== Daftar tamu ===== */

const clean = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
// Nomor WhatsApp disimpan dalam format 62xxxx agar bisa dipakai di wa.me.
const phone = (v) => {
  let d = String(v ?? "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return d.slice(0, 16);
};

async function guard() {
  // Server action bisa dipanggil langsung; selalu periksa sesi admin di sini.
  if (!(await isLoggedIn())) redirect("/admin");
  return neon(process.env.DATABASE_URL);
}

async function insertGuest(sql, { name, param, phone: ph, grp }) {
  if (!name) return 0;
  const rows = await sql`
    INSERT INTO guests (name, param, phone, grp)
    VALUES (${name}, ${param === "kepada" ? "kepada" : "to"}, ${ph}, ${grp})
    ON CONFLICT (lower(trim(name))) DO NOTHING
    RETURNING id`;
  return rows.length;
}

export async function addGuest(formData) {
  const sql = await guard();
  const added = await insertGuest(sql, {
    name: clean(formData.get("name"), 100),
    param: formData.get("param"),
    phone: phone(formData.get("phone")),
    grp: clean(formData.get("grp"), 60),
  });
  redirect(`/admin?tab=tamu&pesan=${added ? "ditambah" : "sudah-ada"}`);
}

// Tambah banyak sekaligus: satu tamu per baris, format "Nama" atau "Nama | 0812xxxx | Grup".
export async function addGuestsBulk(formData) {
  const sql = await guard();
  const param = formData.get("param");
  const lines = String(formData.get("list") || "")
    .split(/\r?\n/)
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter(([n]) => n)
    .slice(0, 500);
  let added = 0;
  for (const [n, ph = "", grp = ""] of lines)
    added += await insertGuest(sql, {
      name: clean(n, 100),
      param,
      phone: phone(ph),
      grp: clean(grp, 60),
    });
  redirect(`/admin?tab=tamu&pesan=massal-${added}-${lines.length}`);
}

// Hapus satu RSVP/ucapan (mis. data uji atau kiriman ganda). Ucapan ikut hilang dari undangan.
export async function deleteRsvp(formData) {
  const sql = await guard();
  const id = Number.parseInt(formData.get("id"), 10);
  if (id) await sql`DELETE FROM rsvp WHERE id = ${id}`;
  redirect("/admin?tab=ucapan&pesan=dihapus");
}

export async function deleteGuest(formData) {
  const sql = await guard();
  const id = Number.parseInt(formData.get("id"), 10);
  if (id) await sql`DELETE FROM guests WHERE id = ${id}`;
  redirect("/admin?tab=tamu&pesan=dihapus");
}
