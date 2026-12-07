// Format teks kecil yang dipakai runtime undangan.

// Tanggal dan jam ucapan, selalu dalam WIB: "5 Des 2026, 14.03 WIB".
export const wishDate = (v) => {
  const d = new Date(v);
  if (isNaN(d)) return "";
  const opt = { timeZone: "Asia/Jakarta" };
  const date = d.toLocaleDateString("id-ID", { ...opt, day: "numeric", month: "short", year: "numeric" });
  const time = d.toLocaleTimeString("id-ID", { ...opt, hour: "2-digit", minute: "2-digit", hour12: false });
  return `${date}, ${time} WIB`;
};

export function htmlSafeJSON(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}
