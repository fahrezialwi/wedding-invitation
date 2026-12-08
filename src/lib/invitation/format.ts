// Format teks kecil yang dipakai halaman undangan.

// Tanggal dan jam ucapan, selalu dalam WIB: "5 Des 2026, 14.03 WIB".
export const wishDate = (v: string): string => {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  const opt = { timeZone: "Asia/Jakarta" };
  const date = d.toLocaleDateString("id-ID", { ...opt, day: "numeric", month: "short", year: "numeric" });
  const time = d.toLocaleTimeString("id-ID", { ...opt, hour: "2-digit", minute: "2-digit", hour12: false });
  return `${date}, ${time} WIB`;
};
