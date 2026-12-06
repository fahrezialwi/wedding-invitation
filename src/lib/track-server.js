// Bantuan bersama untuk API pelacakan (visit, click, event).

export const clean = (v, max) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

export const clientIp = (request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
  request.headers.get("x-real-ip") ||
  null;

// Bot/crawler/peramban otomatis tidak dicatat agar angka kunjungan tidak menggelembung.
// Catatan: jangan masukkan "WhatsApp"/"Instagram" — peramban bawaan aplikasi itu dipakai tamu sungguhan.
// (Crawler pratinjau link WhatsApp tidak menjalankan JavaScript, jadi memang tidak pernah mengirim data.)
const BOT_UA =
  /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|curl|wget|python-|node-fetch|axios|go-http|java\//i;
export const isBot = (request) => {
  const ua = request.headers.get("user-agent") || "";
  return !ua || BOT_UA.test(ua);
};

export const param = (v) => (v === "kepada" || v === "to" ? v : "");
