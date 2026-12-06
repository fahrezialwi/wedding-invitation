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

/* ===== Aksi admin ===== */

const clean = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

async function guard() {
  // Server action bisa dipanggil langsung; selalu periksa sesi admin di sini.
  if (!(await isLoggedIn())) redirect("/admin");
  return neon(process.env.DATABASE_URL);
}

// Hapus satu RSVP/ucapan (mis. data uji atau kiriman ganda). Ucapan ikut hilang dari undangan.
export async function deleteRsvp(formData) {
  const sql = await guard();
  const id = Number.parseInt(formData.get("id"), 10);
  if (id) await sql`DELETE FROM rsvp WHERE id = ${id}`;
  redirect("/admin?tab=ucapan&pesan=dihapus");
}
