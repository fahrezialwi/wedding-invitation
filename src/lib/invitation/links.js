// Mengurai tautan dari konfigurasi undangan (aman, Instagram, YouTube).

export const safeUrl = (value) => {
  try {
    const u = new URL(value);
    return ["https:", "http:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
};

// Terima "@nama", "nama", atau URL instagram.com; hasilkan URL profil dan nama penggunanya.
export const instagramLink = (value) => {
  const raw = String(value || "").trim();
  let handle = "";
  if (/^@?[\w.]{1,30}$/.test(raw)) handle = raw.replace(/^@/, "");
  else {
    try {
      const u = new URL(raw);
      if (/(^|\.)instagram\.com$/.test(u.hostname))
        handle = u.pathname.split("/").filter(Boolean)[0] || "";
    } catch {}
  }
  if (!/^[\w.]{1,30}$/.test(handle)) return { url: "", handle: "" };
  return { url: `https://www.instagram.com/${handle}/`, handle };
};

// Ambil ID video dari tautan YouTube (watch, youtu.be, /live/, /embed/, /shorts/).
export const youtubeVideoId = (value) => {
  try {
    const u = new URL(value);
    const host = u.hostname.replace(/^(www|m)\./, "");
    let id = "";
    if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
    else if (host === "youtube.com" || host === "youtube-nocookie.com")
      id = u.searchParams.get("v") || u.pathname.split("/").filter(Boolean).pop() || "";
    return /^[-\w]{11}$/.test(id) ? id : "";
  } catch {
    return "";
  }
};

export function youtubeId(url){try{const u=new URL(url);const host=u.hostname.replace(/^www\./,'');if(host==='youtu.be')return /^[-\w]{11}$/.test(u.pathname.slice(1))?u.pathname.slice(1):'';if(['youtube.com','m.youtube.com'].includes(host)){const id=u.searchParams.get('v')||u.pathname.split('/').pop();return /^[-\w]{11}$/.test(id)?id:'';}}catch{}return '';}
