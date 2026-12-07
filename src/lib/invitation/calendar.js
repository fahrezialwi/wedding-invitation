// Penyusun berkas kalender (.ics) untuk tombol Simpan ke Kalender.

export function escapeICS(s) {
  return String(s)
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export function icsDate(date) {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

export function foldICS(line) {
  let parts = [],
    current = "",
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
