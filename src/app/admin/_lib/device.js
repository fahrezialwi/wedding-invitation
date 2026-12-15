// Rincian perangkat dari user agent + data tambahan yang dikirim halaman (ukuran layar,
// model & versi OS dari Client Hints). Tidak ada sidik jari (fingerprinting): hanya yang
// memang dikirim browser untuk menyesuaikan tampilan.

// Kode model iPhone (dari user agent Instagram/Facebook) ke nama yang dikenal.
const IPHONE = {
  "10,1": "8", "10,4": "8", "10,2": "8 Plus", "10,5": "8 Plus", "10,3": "X", "10,6": "X",
  "11,2": "XS", "11,4": "XS Max", "11,6": "XS Max", "11,8": "XR",
  "12,1": "11", "12,3": "11 Pro", "12,5": "11 Pro Max", "12,8": "SE (2020)",
  "13,1": "12 mini", "13,2": "12", "13,3": "12 Pro", "13,4": "12 Pro Max",
  "14,4": "13 mini", "14,5": "13", "14,2": "13 Pro", "14,3": "13 Pro Max", "14,6": "SE (2022)",
  "14,7": "14", "14,8": "14 Plus", "15,2": "14 Pro", "15,3": "14 Pro Max",
  "15,4": "15", "15,5": "15 Plus", "16,1": "15 Pro", "16,2": "15 Pro Max",
  "17,3": "16", "17,4": "16 Plus", "17,1": "16 Pro", "17,2": "16 Pro Max", "17,5": "16e",
};

function osVersion(ua, hint) {
  const major = Number.parseInt(hint, 10);
  let m = ua.match(/\biOS (\d+)[_.](\d+)/) || ua.match(/(?:iPhone|iPad|CPU) OS (\d+)[_.](\d+)/);
  if (m) return `${/iPad/.test(ua) ? "iPadOS" : "iOS"} ${m[1]}.${m[2]}`;
  if (/Android/.test(ua)) {
    // Instagram Android: "Android (34/14; ...)" = API 34 / Android 14.
    m = ua.match(/Android \(\d+\/(\d+(?:\.\d+)?)/);
    if (m) return `Android ${m[1]}`;
    if (Number.isFinite(major) && major > 0) return `Android ${major}`;
    // Chrome menyamarkan versinya jadi "Android 10; K"; versi asli hanya dari Client Hints.
    m = ua.match(/Android (\d+(?:\.\d+)?)/);
    if (m && !/Android 10; K\b/.test(ua)) return `Android ${m[1]}`;
    return "Android";
  }
  if (/Windows/.test(ua)) return Number.isFinite(major) ? (major >= 13 ? "Windows 11" : "Windows 10") : "Windows";
  if (/Mac OS X/.test(ua)) return Number.isFinite(major) && major > 0 ? `macOS ${major}` : "macOS";
  return "";
}

function model(ua, hint) {
  if (hint) return hint;
  // Instagram iOS: "(iPhone14,5; iOS 17_0; ...)"; Facebook: "FBDV/iPhone14,5".
  let m = ua.match(/\b(iPhone|iPad)(\d+,\d+)/);
  if (m) return m[1] === "iPhone" && IPHONE[m[2]] ? `iPhone ${IPHONE[m[2]]}` : `${m[1]} ${m[2]}`;
  // Instagram Android: "Android (34/14; 420dpi; 1080x2340; samsung; SM-A536E; ...)".
  m = ua.match(/Android \([^;]+; [^;]+; [^;]+; ([^;]+); ([^;]+);/);
  if (m) return `${m[1].charAt(0).toUpperCase()}${m[1].slice(1)} ${m[2]}`.trim();
  // User agent Android lama: "Android 11; SM-A125F Build/...".
  m = ua.match(/Android [\d.]+; ([^;)]+?)(?: Build\/|\))/);
  if (m && m[1] !== "K" && !/wv$/.test(m[1])) return m[1].trim();
  if (/iPad/.test(ua)) return "iPad";
  if (/iPhone/.test(ua)) return "iPhone";
  return "";
}

// Model HP saja (mis. "Redmi Note 9", "iPhone 13"); kosong bila tidak diketahui.
export const modelHp = (v) => model(v.user_agent || "", v.device_model);

// "393x873@3" -> "393×873"
const layar = (screen) => {
  const m = String(screen || "").match(/^(\d+)x(\d+)/);
  return m ? `layar ${m[1]}×${m[2]}` : "";
};

export function perangkatDetail(v) {
  const ua = v.user_agent || "";
  return [osVersion(ua, v.os_version), model(ua, v.device_model), layar(v.screen)].filter(Boolean).join(" · ");
}

// Browser yang dipakai + versinya. Browser di dalam aplikasi (Instagram, WhatsApp, dll.)
// disebut nama aplikasinya, dengan catatan "dalam aplikasi".
const BROWSERS = [
  ["Instagram", /Instagram ([\d.]+)/],
  ["WhatsApp", /WhatsApp\/([\d.]+)/],
  ["Facebook", /FBAV\/([\d.]+)/],
  ["Facebook", /FBAN\//],
  ["LINE", /Line\/([\d.]+)/],
  ["TikTok", /(?:musical_ly|BytedanceWebview|TikTok)[_/]?([\d.]+)?/],
  ["Edge", /Edg(?:iOS|A)?\/([\d.]+)/],
  ["Opera", /(?:OPR|OPiOS)\/([\d.]+)/],
  ["Samsung Internet", /SamsungBrowser\/([\d.]+)/],
  ["Mi Browser", /MiuiBrowser\/([\d.]+)/],
  ["Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/],
  ["Chrome", /CriOS\/([\d.]+)/],
  ["Chrome", /Chrome\/([\d.]+)/],
  ["Safari", /Version\/([\d.]+).*Safari/],
  ["Safari", /Safari\//],
];
const IN_APP = new Set(["Instagram", "WhatsApp", "Facebook", "LINE", "TikTok"]);

// Versi cukup dua angka depan: "143.0.7499.40" -> "143", "18.2" -> "18.2".
const shortVersion = (v = "") => {
  const [a, b] = v.split(".");
  return b && b !== "0" && Number(a) < 40 ? `${a}.${b}` : a || "";
};

export function browserInfo(ua = "") {
  for (const [nama, re] of BROWSERS) {
    const m = ua.match(re);
    if (!m) continue;
    let catatan = "";
    if (IN_APP.has(nama)) catatan = "dalam aplikasi";
    // WebView Android (aplikasi lain yang menampilkan halaman), bukan Chrome biasa.
    else if (nama === "Chrome" && /; wv\)/.test(ua)) catatan = "WebView aplikasi";
    return { nama, versi: shortVersion(m[1]), catatan };
  }
  return { nama: ua ? "Lainnya" : "—", versi: "", catatan: "" };
}
