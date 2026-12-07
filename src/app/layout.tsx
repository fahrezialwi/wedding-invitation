import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Scheherazade_New } from "next/font/google";
import "./globals.css";
import wedding from "@/config/wedding.json";

const arabic = Scheherazade_New({
  subsets: ["arabic"],
  weight: "400",
  variable: "--font-arabic",
});

export const metadata: Metadata = {
  title: "#diPInangALWI",
  description: "Undangan pernikahan " + wedding.bride + " & " + wedding.groom,
  referrer: "strict-origin-when-cross-origin",
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#35563a",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={arabic.variable}>
      <body className="locked">{children}</body>
    </html>
  );
}
