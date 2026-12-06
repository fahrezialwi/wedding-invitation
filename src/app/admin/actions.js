"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, safeEqual, sessionToken } from "./auth";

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
