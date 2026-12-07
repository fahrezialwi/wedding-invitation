// Berkas kalender (.ics) untuk tombol Simpan ke Kalender.
import { type WeddingConfig, weddingDate } from "@/lib/invitation/config";

function escapeICS(s: string): string {
  return String(s).replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

function icsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

// Baris .ics maksimal 75 bita; sisanya dilanjutkan dengan spasi di baris berikutnya.
function foldICS(line: string): string {
  const parts: string[] = [];
  let current = "",
    bytes = 0;
  for (const ch of line) {
    const len = new TextEncoder().encode(ch).length;
    if (bytes + len > 73) {
      parts.push(current);
      current = " " + ch;
      bytes = 1 + len;
    } else {
      current += ch;
      bytes += len;
    }
  }
  parts.push(current);
  return parts.join("\r\n");
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
}

// Satu acara gabungan Akad & Resepsi; jam selesai memakai perkiraan dari receptionEnd.
export function downloadCalendar(c: WeddingConfig) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Serat Katresnan//Wedding//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:akad-resepsi-${c.date}-${encodeURIComponent(c.groom + c.bride)}@serat-katresnan.local`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(weddingDate(c, c.akadStart))}`,
    `DTEND:${icsDate(weddingDate(c, c.receptionEnd))}`,
    `SUMMARY:${escapeICS(`Akad & Resepsi ${c.groom} & ${c.bride}`)}`,
    `LOCATION:${escapeICS(`${c.venue}, ${c.address}`)}`,
    `DESCRIPTION:${escapeICS(`Undangan pernikahan ${c.groom} & ${c.bride}. Waktu mengikuti WIB (UTC+07:00).`)}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:Pengingat acara pernikahan",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  downloadBlob(
    new Blob([lines.map(foldICS).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" }),
    `pernikahan-${c.groom}-${c.bride}.ics`,
  );
}
