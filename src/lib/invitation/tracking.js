// Pelacakan kunjungan, klik, dan aktivitas tamu (dikirim ke /api/visit, /api/click, /api/event).
export function setupTracking({ urlParams, $, $$, listen }) {
  // ===== Pelacakan: kunjungan (kapan, IP, lokasi) dan setiap klik tombol/tautan =====
  // Dilewati saat mode pratinjau/edit dan saat dibuka lokal (kecuali ?track=1 untuk tes).
  // Skrip bisa terpanggil dua kali dalam satu pemuatan; semuanya dipasang sekali saja.
  const trackable =
    !urlParams.has("preview") &&
    !urlParams.has("edit") &&
    (!["localhost", "127.0.0.1"].includes(location.hostname) || urlParams.has("track"));
  if (trackable && !window.__tracking) {
    // Penerima dari link (?kepada= / ?to=) = jembatan antar tabel visits, clicks, dan rsvp.
    // session_id menghubungkan klik dengan kunjungan (pemuatan halaman) yang sama.
    const base = {
      invitedTo: (urlParams.get("kepada") || urlParams.get("to") || "").trim().slice(0, 100),
      param: urlParams.has("kepada") ? "kepada" : urlParams.has("to") ? "to" : "",
      sessionId:
        crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2),
    };
    window.__tracking = base;
    const post = (url, data) => {
      const body = JSON.stringify({ ...base, ...data });
      // sendBeacon tetap terkirim walau halaman langsung pindah (mis. tautan Maps/Instagram).
      if (!navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" })))
        fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          body,
        }).catch(() => {});
    };
    // Ukuran layar + model & versi OS (Client Hints, hanya browser berbasis Chromium) untuk
    // rincian perangkat di admin. Ditunggu sebentar saja agar kunjungan tetap cepat tercatat.
    const hints = Promise.race([
      navigator.userAgentData?.getHighEntropyValues?.(["model", "platformVersion"]).catch(() => null) ||
        Promise.resolve(null),
      new Promise((r) => setTimeout(() => r(null), 600)),
    ]);
    hints.then((h) =>
      post("/api/visit", {
        url: location.pathname + location.search,
        referrer: document.referrer,
        screen: `${screen.width}x${screen.height}@${Math.round((window.devicePixelRatio || 1) * 100) / 100}`,
        model: h?.model || "",
        osVersion: h?.platformVersion || "",
      }),
    );
    const clickable = 'a, button, summary, [role="button"], input[type="checkbox"], input[type="radio"]';
    document.addEventListener(
      "click",
      (e) => {
        const el = e.target.closest?.(clickable);
        if (!el) return;
        const text = (el.getAttribute("aria-label") || el.textContent || el.querySelector("img")?.alt || el.value || "")
          .replace(/\s+/g, " ")
          .trim();
        post("/api/click", {
          elementId: el.id || "",
          label: (el.dataset.track || text).slice(0, 120),
          href: el.tagName === "A" ? el.href : "",
          section: el.closest("section[id], [role=dialog][id], dialog[id], aside, #cover")?.id || "",
        });
      },
      true,
    );

    // Event umum: section yang dilihat, lama membaca, musik, dan progres video.
    const sent = new Set();
    const event = (type, name, value = null, once = true) => {
      const key = `${type}:${name}`;
      if (once && sent.has(key)) return;
      sent.add(key);
      post("/api/event", { type, name, value });
    };

    // Kecepatan buka di HP tamu: detik sampai foto sampul tampil & halaman selesai dimuat,
    // plus jenis jaringan (hanya browser berbasis Chromium yang memberi tahu).
    const perf = (name, sec) => event("perf", name, Math.round(sec * 100) / 100);
    const coverImg = $("#cover img[data-photo]");
    if (coverImg) {
      if (coverImg.complete && coverImg.naturalWidth) {
        const entry = performance.getEntriesByName(coverImg.currentSrc || coverImg.src)[0];
        perf("sampul", (entry ? entry.responseEnd : performance.now()) / 1000);
      } else listen(coverImg, "load", () => perf("sampul", performance.now() / 1000), { once: true });
    }
    const pageLoaded = () =>
      perf("halaman", (performance.getEntriesByType("navigation")[0]?.loadEventStart || performance.now()) / 1000);
    if (document.readyState === "complete") pageLoaded();
    else listen(window, "load", pageLoaded, { once: true });
    const net = navigator.connection?.effectiveType;
    if (net) event("perf", `jaringan:${net}`, navigator.connection.downlink ?? null);

    // Section dianggap dilihat bila >= 35% bagiannya tampil (setelah sampul dibuka).
    const seen = new IntersectionObserver(
      (items) =>
        items.forEach((it) => {
          if (it.isIntersecting && !document.querySelector("#cover:not([hidden]):not(.opened)"))
            event("section", it.target.id);
        }),
      { threshold: [0.35] },
    );
    const observeSections = () =>
      $$("section.section[id]").forEach((el) => {
        if (el.hidden) return;
        // Amati ulang: section yang sudah tampil di balik sampul (mis. Pembuka) ikut tercatat.
        seen.unobserve(el);
        seen.observe(el);
      });
    observeSections();
    $("#open-invitation")?.addEventListener("click", () => setTimeout(observeSections, 1600));

    // Lama membaca: hanya menghitung waktu saat tab aktif; dikirim tiap kali tab disembunyikan/ditutup.
    let activeMs = 0,
      since = document.hidden ? 0 : performance.now();
    const flushDuration = () => {
      if (since) activeMs += performance.now() - since;
      since = 0;
      if (activeMs >= 1000)
        post("/api/event", { type: "duration", name: "aktif", value: Math.round(activeMs / 1000) });
    };
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) flushDuration();
      else since = performance.now();
    });
    window.addEventListener("pagehide", flushDuration);
    // Cadangan bila browser ditutup paksa: kirim juga tiap 30 detik selama halaman aktif.
    setInterval(() => {
      if (document.hidden) return;
      flushDuration();
      since = performance.now();
    }, 30000);

    // Musik: dicatat saat statusnya berubah menjadi diputar atau dijeda.
    let lastMusic = "";
    new MutationObserver(() => {
      const st = document.body.dataset.musicState;
      if ((st === "playing" || st === "paused") && st !== lastMusic) {
        lastMusic = st;
        event("music", st === "playing" ? "diputar" : "dijeda", null, false);
      }
    }).observe(document.body, { attributes: true, attributeFilter: ["data-music-state"] });

    // Galeri: foto/video mana saja yang dibuka di popup.
    window.addEventListener("wedding:gallery", (e) => {
      const name = e.detail?.name;
      if (name) event("galeri", name);
    });

    // Video: mulai diputar dan tonggak 25/50/75/100% per pemutar.
    const durations = {};
    window.addEventListener("wedding:video", (e) => {
      const { frame, state, currentTime, duration } = e.detail || {};
      if (!frame) return;
      const name = frame === "live-frame" ? "live" : "prewedding";
      if (duration) durations[frame] = duration;
      if (state === 1) event("video", `${name}:mulai`);
      if (state === 0) event("video", `${name}:100%`);
      const total = durations[frame];
      if (total && currentTime != null)
        [25, 50, 75].forEach((m) => {
          if (currentTime / total >= m / 100) event("video", `${name}:${m}%`);
        });
    });
  }
}
