import initialConfig from "../config/wedding.json";
import { isRsvpOpen, rsvpDeadlineLabel } from "./rsvp-deadline";

// Preserve the original Olive interactions with lifecycle cleanup for React.
export function initializeInvitation() {
  const controller = new AbortController();
  const timers = new Set(),
    intervals = new Set(),
    frames = new Set(),
    observers = [];
  const listen = (target, type, handler, options = {}) =>
    target.addEventListener(
      type,
      handler,
      typeof options === "boolean"
        ? { capture: options, signal: controller.signal }
        : { ...options, signal: controller.signal },
    );
  const later = (fn, ms) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };
  const every = (fn, ms) => {
    const id = window.setInterval(fn, ms);
    intervals.add(id);
    return id;
  };
  const frame = (fn) => {
    const id = requestAnimationFrame(() => {
      frames.delete(id);
      fn();
    });
    frames.add(id);
    return id;
  };
  const observe = (...args) => {
    const observer = new IntersectionObserver(...args);
    observers.push(observer);
    return observer;
  };
  document.body.classList.add("locked");
  ("use strict");

  document.documentElement.classList.add("js");
  // WEDDING_CONFIG: seluruh isi utama undangan berasal dari blok JSON di atas.
  let WEDDING_CONFIG = structuredClone(initialConfig);
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  // Nama tamu dari ?to= atau ?kepada=. Keduanya sama, tetapi ?kepada= dipakai untuk
  // tamu keluarga Nasution sehingga nama orang tua mempelai pria memakai versi Nasution.
  const urlParams = new URLSearchParams(location.search);
  const forNasution = urlParams.has("kepada");
  const guest =
    (urlParams.get("kepada") || urlParams.get("to") || "Tamu Undangan")
      .trim()
      .slice(0, 100) || "Tamu Undangan";
  const music = $("#music");
  const photoSelector = '[data-photo], .portrait img, #gallery-grid img, #gallery-stage-image, #lightbox-image';
  const watchedPhotos = new WeakSet();
  function watchPhoto(image) {
    if (!image.matches(photoSelector)) return;
    const update = () => {
      if (!image.getAttribute("src")) {
        image.dataset.photoState = "empty";
      } else if (image.complete) {
        image.dataset.photoState = image.naturalWidth > 0 ? "ready" : "error";
      } else {
        image.dataset.photoState = "loading";
      }
    };
    if (!watchedPhotos.has(image)) {
      watchedPhotos.add(image);
      listen(image, "load", update);
      listen(image, "error", update);
    }
    update();
  }
  const photoObserver = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "attributes") watchPhoto(record.target);
      else for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node instanceof HTMLImageElement) watchPhoto(node);
        node.querySelectorAll(photoSelector).forEach(watchPhoto);
      }
    }
  });
  photoObserver.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["src"],
  });
  observers.push(photoObserver);
  $$(photoSelector).forEach(watchPhoto);
  let opened = false,
    savedConfig = structuredClone(WEDDING_CONFIG),
    mediaDraft = {},
    uploadQueue = Promise.resolve(),
    toastTimer;
  const safeUrl = (value) => {
    try {
      const u = new URL(value);
      return ["https:", "http:"].includes(u.protocol) ? u.href : "";
    } catch {
      return "";
    }
  };
  // Terima "@nama", "nama", atau URL instagram.com; hasilkan URL profil dan nama penggunanya.
  const instagramLink = (value) => {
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
  const youtubeVideoId = (value) => {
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
  // Tautan YouTube tampil sebagai pratinjau video; tautan lain tetap berupa tombol.
  function renderLive(c) {
    const url = safeUrl(c.liveUrl),
      id = url ? youtubeVideoId(url) : "",
      frame = $("#live-frame"),
      src = id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}` : "";
    if (frame.getAttribute("src") !== src) {
      if (src) frame.setAttribute("src", src);
      else frame.removeAttribute("src");
    }
    $("#live-video").hidden = !id;
    $("#live-link").href = url;
    $("#live-link").hidden = !url || !!id;
    $("#live-youtube").href = url;
    $("#live-youtube").hidden = !id;
    $("#live-empty").hidden = !!url;
  }
  // Video prewedding (YouTube) di Galeri: thumbnail, diklik → popup besar.
  let galleryVideoId = "";
  function renderGalleryVideo(c) {
    const url = safeUrl(c.galleryVideoUrl || ""),
      id = url ? youtubeVideoId(url) : "",
      box = $("#gallery-video"),
      thumb = $("#gallery-video-thumb");
    if (!box || !thumb) return;
    galleryVideoId = id;
    const src = id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
    if (thumb.getAttribute("src") !== src) {
      if (src) thumb.setAttribute("src", src);
      else thumb.removeAttribute("src");
    }
    box.hidden = !id;
  }
  function toast(message) {
    $("#toast").textContent = message;
    $("#toast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = later(() => $("#toast").classList.remove("show"), 4000);
  }
  // Setelah batas RSVP lewat (rsvpDeadline, 23.59 WIB), sampul berganti ucapan terima kasih.
  // Untuk melihat tampilannya sebelum waktunya: tambahkan ?sampul=terimakasih di link.
  function applyThankYouCover() {
    const ended = !isRsvpOpen(WEDDING_CONFIG.rsvpDeadline);
    if (!ended && urlParams.get("sampul") !== "terimakasih") return;
    document.documentElement.classList.add("after-wedding");
    $("#cover .cover-label").textContent = "Terima Kasih";
    $("#cover .greeting").textContent = "Terima kasih, Bapak/Ibu/Saudara/i";
    $("#cover .at-place").textContent = "atas doa dan restu di hari bahagia kami";
    const open = $("#open-invitation");
    open.lastChild.textContent = "Lihat Undangan";
  }
  function dateObject(time = "12:00") {
    return new Date(`${WEDDING_CONFIG.date}T${time}:00+07:00`);
  }
  function fmtDate(options) {
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      ...options,
    }).format(dateObject());
  }
  function dateBindings() {
    const c = WEDDING_CONFIG;
    return {
      ...c,
      groomParents:
        forNasution && c.groomParentsNasution
          ? c.groomParentsNasution
          : c.groomParents,
      couple: `${c.bride} & ${c.groom}`,
      monogram: c.groom.slice(0, 1) + c.bride.slice(0, 1),
      groomInitial: c.groom.slice(0, 1),
      brideInitial: c.bride.slice(0, 1),
      numericDate: `${fmtDate({
        day: "2-digit",
      })} . ${fmtDate({
        month: "2-digit",
      })} . ${fmtDate({
        year: "numeric",
      })}`,
      fullDate: fmtDate({
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      weekday: fmtDate({
        weekday: "long",
      }),
      day: fmtDate({
        day: "2-digit",
      }),
      month: fmtDate({
        month: "long",
      }),
      year: fmtDate({
        year: "numeric",
      }),
      akadLabel: `${c.akadStart.replace(":", ".")} – ${c.akadEnd.replace(":", ".")} WIB`,
      receptionLabel: `${c.receptionStart.replace(":", ".")} – ${c.receptionEnd.replace(":", ".")} WIB`,
      // Akad & Resepsi digabung dalam satu kartu.
      eventLabel: `${c.akadStart.replace(":", ".")} WIB – selesai`,
    };
  }
  function render() {
    const c = WEDDING_CONFIG,
      b = dateBindings();
    $$("[data-bind]").forEach(
      (el) => (el.textContent = b[el.dataset.bind] ?? ""),
    );
    $$("[data-guest]").forEach((el) => (el.textContent = guest));
    document.title = `${b.couple} · ${WEDDING_CONFIG.designVariant} — ${b.fullDate}`;
    $('meta[name="description"]').content =
      `Undangan pernikahan ${b.couple}, ${b.fullDate}.`;
    ["bride", "groom"].forEach((role) => {
      const portrait = $(`#portrait-${role}`);
      portrait.replaceChildren();
      if (c[role + "Photo"]) {
        const im = document.createElement("img");
        // lazy harus dipasang sebelum src; foto mempelai baru diunduh saat mendekati layar.
        im.loading = "lazy";
        im.fetchPriority = "low";
        im.src = c[role + "Photo"];
        im.alt = `Foto ${c[role]}`;
        portrait.append(im);
      } else {
        const initial = document.createElement("span");
        initial.className = "initial";
        initial.textContent = c[role].slice(0, 1);
        const cap = document.createElement("span");
        cap.className = "photo-caption";
        cap.textContent =
          role === "bride" ? "Sang mempelai wanita" : "Sang mempelai pria";
        portrait.append(initial, cap);
      }
      const link = $(`#${role}-instagram`),
        ig = instagramLink(c[role + "Instagram"]);
      link.href = ig.url;
      link.hidden = !ig.url;
      link.querySelector(".instagram-handle").textContent = ig.handle
        ? "@" + ig.handle
        : "Instagram";
    });
    $$(".map-link").forEach((a) => {
      a.href = safeUrl(c.mapUrl);
      a.hidden = !safeUrl(c.mapUrl);
    });
    $("#live").hidden = !safeUrl(c.liveUrl);
    renderLive(c);
    renderGalleryVideo(c);
    $("#bank-content").hidden = !(c.bank && c.account);
    $("#bank-empty").hidden = !!(c.bank && c.account);
    $("#gift-address-content").hidden = !c.giftAddress;
    renderRsvpWindow(c);
    if (music.getAttribute("src") !== (c.music || null)) {
      music.pause();
      if (c.music) music.src = c.music;
      else music.removeAttribute("src");
      updateMusicState();
    }
    $("#sound-button").hidden = !opened;
    renderGallery();
    updateCountdown();
    renderWishes();
    refreshExtra();
  }
  let galleryExpanded = false;
  function renderGallery() {
    const grid = $("#gallery-grid");
    grid.replaceChildren();
    const photos = WEDDING_CONFIG.gallery;
    // Maksimal 9 kotak; kotak ke-9 jadi tombol "Lihat lainnya".
    const limit = 9;
    const collapsed = !galleryExpanded && photos.length > limit;
    const n = collapsed ? limit : photos.length || 4;
    for (let i = 0; i < n; i++) {
      const button = document.createElement(photos.length ? "button" : "div");
      button.className = "gallery-tile";
      if (photos.length) {
        button.type = "button";
        button.setAttribute("aria-label", `Buka foto ${i + 1}`);
        const im = document.createElement("img");
        im.src = photos[i];
        im.alt = `Momen ${WEDDING_CONFIG.bride} & ${WEDDING_CONFIG.groom}, foto ${i + 1}`;
        im.loading = "lazy";
        button.append(im);
        if (collapsed && i === limit - 1) {
          button.classList.add("gallery-more");
          button.setAttribute("aria-label", `Lihat ${photos.length - i} foto lainnya`);
          const more = document.createElement("span");
          more.className = "gallery-more-label";
          const count = document.createElement("strong");
          count.textContent = `+${photos.length - i}`;
          const text = document.createElement("span");
          text.textContent = "Lihat lainnya";
          more.append(count, text);
          button.append(more);
          listen(button, "click", () => {
            galleryExpanded = true;
            renderGallery();
          });
        } else listen(button, "click", () => openLightbox(i));
      } else {
        const d = document.createElement("div");
        d.className = "gallery-empty";
        const t = document.createElement("span");
        t.className = "script";
        t.textContent =
          i % 2
            ? "Us"
            : WEDDING_CONFIG.groom.slice(0, 1) +
              WEDDING_CONFIG.bride.slice(0, 1);
        const cap = document.createElement("span");
        cap.className = "micro";
        cap.textContent = [
          "A moment to remember",
          "Together, always",
          "Our little story",
          "Forever begins",
        ][i];
        d.append(t, cap);
        button.append(d);
      }
      const num = document.createElement("span");
      num.className = "tile-number";
      num.textContent = String(i + 1).padStart(2, "0");
      button.append(num);
      grid.append(button);
    }
    $("#gallery-note").textContent = photos.length
      ? "Sentuh foto untuk melihat lebih dekat."
      : "Potret kebahagiaan kami akan hadir di sini.";
  }
  function updateCountdown() {
    const diff = Math.max(
      0,
      dateObject(WEDDING_CONFIG.akadStart).getTime() - Date.now(),
    );
    const total = Math.floor(diff / 1000);
    const values = [
      Math.floor(total / 86400),
      Math.floor(total / 3600) % 24,
      Math.floor(total / 60) % 60,
      total % 60,
    ];
    ["days", "hours", "mins", "secs"].forEach(
      (x, i) =>
        ($("#cd-" + x).textContent = String(values[i]).padStart(2, "0")),
    );
    $("#countdown-note").hidden = diff > 0;
  }
  listen($("#open-invitation"), "click", () => {
    opened = true;
    $("#invitation").inert = false;
    $("#cover").classList.add("opened");
    $("#cover").inert = true;
    document.body.classList.remove("locked");
    window.scrollTo(0, 0);
    $("#bottom-nav").classList.add("shown");
    if (WEDDING_CONFIG.music) {
      $("#sound-button").hidden = false;
    }
    later(() => {
      $("#cover").hidden = true;
      const heading = $("#home h2");
      heading.tabIndex = -1;
      heading.focus({
        preventScroll: true,
      });
    }, 1600);
  });
  function updateMusicState() {
    const playing = !music.paused;
    $("#sound-button").classList.toggle("playing", playing);
    $("#sound-button").setAttribute("aria-pressed", String(playing));
    $("#sound-button").setAttribute(
      "aria-label",
      playing ? "Jeda musik" : "Putar musik",
    );
  }
  listen(music, "play", updateMusicState);
  listen(music, "pause", updateMusicState);
  listen(music, "error", () =>
    toast("Musik belum dapat diputar. Coba unggah ulang berkas MP3."),
  );
  listen($("#sound-button"), "click", toggleSoundtrack);
  listen(document, "visibilitychange", () => {
    if (document.hidden) music.pause();
  });
  if ("IntersectionObserver" in window) {
    const revealObserver = observe(
      (items) =>
        items.forEach((item) => {
          if (item.isIntersecting) {
            // Elemen dengan data-reveal-group yang sama muncul serentak (mis. judul + formulir RSVP).
            const group = item.target.dataset.revealGroup;
            const targets = group
              ? $$(`[data-reveal-group="${group}"]`)
              : [item.target];
            targets.forEach((el) => {
              el.classList.add("visible");
              revealObserver.unobserve(el);
            });
          }
        }),
      {
        threshold: 0.08,
      },
    );
    $$(".reveal").forEach((el) => revealObserver.observe(el));
    const navObserver = observe(
      (items) => {
        const visible = items
          .filter((i) => i.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length) {
          const id = visible[0].target.id;
          $$(".bottom-nav a").forEach((a) => {
            const active = a.hash === "#" + id;
            a.classList.toggle("active", active);
            if (active) a.setAttribute("aria-current", "location");
            else a.removeAttribute("aria-current");
          });
        }
      },
      {
        rootMargin: "-10% 0px -55% 0px",
        threshold: 0,
      },
    );
    ["home", "mempelai", "acara", "galeri", "rsvp"].forEach((id) =>
      navObserver.observe(document.getElementById(id)),
    );
  } else document.documentElement.classList.add("no-motion");
  listen($("#gift-toggle"), "click", () => {
    const show = $("#gift-details").hidden;
    $("#gift-details").hidden = !show;
    $("#gift-toggle").setAttribute("aria-expanded", String(show));
  });
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      toast("Berhasil disalin.");
    } catch {
      const el = document.createElement("textarea");
      el.value = value;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.append(el);
      el.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {}
      el.remove();
      toast(ok ? "Berhasil disalin." : "Salin secara manual: " + value);
    }
  }
  listen($("#copy-account"), "click", () => copy(WEDDING_CONFIG.account));
  listen($("#copy-address"), "click", () => copy(WEDDING_CONFIG.giftAddress));
  $$("[data-copy]").forEach((btn) =>
    listen(btn, "click", () => copy(btn.dataset.copy)),
  );
  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    later(() => URL.revokeObjectURL(url), 20000);
  }
  function escapeICS(s) {
    return String(s)
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,");
  }
  function icsDate(date) {
    return date
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  }
  function foldICS(line) {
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
  listen($("#calendar"), "click", saveCalendar);
  listen($("#rsvp-calendar"), "click", saveCalendar);
  function saveCalendar() {
    const c = WEDDING_CONFIG,
      now = icsDate(new Date());
    // Satu acara gabungan; jam selesai memakai perkiraan dari receptionEnd.
    const events = [["akad-resepsi", "Akad & Resepsi", c.akadStart, c.receptionEnd]];
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Serat Katresnan//Wedding//ID",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
    ];
    events.forEach(([id, label, start, end]) => {
      lines.push(
        "BEGIN:VEVENT",
        `UID:${id}-${c.date}-${encodeURIComponent(c.groom + c.bride)}@serat-katresnan.local`,
        `DTSTAMP:${now}`,
        `DTSTART:${icsDate(dateObject(start))}`,
        `DTEND:${icsDate(dateObject(end))}`,
        `SUMMARY:${escapeICS(label + " " + c.groom + " & " + c.bride)}`,
        `LOCATION:${escapeICS(c.venue + ", " + c.address)}`,
        `DESCRIPTION:${escapeICS("Undangan pernikahan " + c.groom + " & " + c.bride + ". Waktu mengikuti WIB (UTC+07:00).")}`,
        "BEGIN:VALARM",
        "TRIGGER:-P1D",
        "ACTION:DISPLAY",
        "DESCRIPTION:Pengingat acara pernikahan",
        "END:VALARM",
        "END:VEVENT",
      );
    });
    lines.push("END:VCALENDAR");
    downloadBlob(
      new Blob([lines.map(foldICS).join("\r\n") + "\r\n"], {
        type: "text/calendar;charset=utf-8",
      }),
      "pernikahan-" + c.groom + "-" + c.bride + ".ics",
    );
    toast("Kalender diunduh. Buka berkas untuk menyimpan acaranya.");
  }
  // Ucapan tamu dimuat dari database (Neon) lewat /api/rsvp, bertahap (lazy load):
  // 20 ucapan pertama, lalu 20 berikutnya setiap kali daftar digulir mendekati bawah.
  const WISHES_PAGE = 20;
  let wishesCache = null,
    wishesError = false,
    wishesHasMore = false,
    wishesLoading = false;
  // RSVP tanpa ucapan tetap ditampilkan (dengan keterangan hadir/berhalangan).
  const validWish = (x) =>
    x && typeof x.name === "string" && x.name.trim() && typeof x.message === "string";
  async function fetchWishes(before) {
    const q = new URLSearchParams({ limit: String(WISHES_PAGE) });
    if (before) q.set("before", before);
    const res = await fetch("/api/rsvp?" + q, { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  }
  async function loadWishes() {
    try {
      const data = await fetchWishes();
      wishesCache = Array.isArray(data.wishes) ? data.wishes : [];
      wishesHasMore = !!data.hasMore;
      wishesError = false;
    } catch {
      wishesError = true;
    }
    renderWishes();
  }
  async function loadMoreWishes() {
    if (wishesLoading || !wishesHasMore || !wishesCache?.length) return;
    wishesLoading = true;
    updateWishesLoader();
    try {
      const last = wishesCache[wishesCache.length - 1];
      const data = await fetchWishes(last.created_at);
      const more = Array.isArray(data.wishes) ? data.wishes : [];
      wishesCache = [...wishesCache, ...more];
      wishesHasMore = !!data.hasMore && more.length > 0;
      appendWishes(more);
    } catch {
      // Gagal sementara: coba lagi saat daftar digulir berikutnya.
    }
    wishesLoading = false;
    updateWishesLoader();
    frame(maybeLoadMoreWishes);
  }
  // Muat lanjutan bila sudah dekat dasar daftar (atau daftar belum cukup panjang untuk digulir).
  function maybeLoadMoreWishes() {
    const l = $("#wishes-list");
    if (l.scrollHeight - l.scrollTop - l.clientHeight < 160) loadMoreWishes();
  }
  // Tanggal dan jam ucapan, selalu dalam WIB: "5 Des 2026, 14.03 WIB".
  const wishDate = (v) => {
    const d = new Date(v);
    if (isNaN(d)) return "";
    const opt = { timeZone: "Asia/Jakarta" };
    const date = d.toLocaleDateString("id-ID", { ...opt, day: "numeric", month: "short", year: "numeric" });
    const time = d.toLocaleTimeString("id-ID", { ...opt, hour: "2-digit", minute: "2-digit", hour12: false });
    return `${date}, ${time} WIB`;
  };
  // Efek pudar di bawah daftar ucapan hanya saat masih ada ucapan di bawahnya.
  function updateWishesFade() {
    const l = $("#wishes-list");
    l.classList.toggle("has-more", l.scrollHeight - l.scrollTop - l.clientHeight > 4);
  }
  listen(
    $("#wishes-list"),
    "scroll",
    () => {
      updateWishesFade();
      maybeLoadMoreWishes();
    },
    { passive: true },
  );
  listen(window, "resize", updateWishesFade);
  function renderWishes() {
    const list = $("#wishes-list");
    list.replaceChildren();
    frame(updateWishesFade);
    const wishes = (wishesCache || []).filter(validWish);
    if (!wishes.length) {
      const p = document.createElement("p");
      p.className = "empty-wishes";
      p.textContent =
        wishesCache === null
          ? wishesError
            ? "Ucapan belum dapat dimuat. Muat ulang halaman untuk mencoba lagi."
            : "Memuat ucapan…"
          : "Jadilah yang pertama merangkai doa untuk kami.";
      list.append(p);
      return;
    }
    appendWishes(wishes);
    frame(maybeLoadMoreWishes);
  }
  function wishElement(w) {
    const d = document.createElement("article");
    d.className = "wish";
    const title = document.createElement("h4");
    title.textContent = w.name.slice(0, 100);
    const msg = document.createElement("p");
    if (w.message.trim()) msg.textContent = w.message.slice(0, 500);
    else {
      msg.className = "wish-attendance";
      msg.textContent =
        w.attendance === "yes" ? "Akan hadir" : w.attendance === "no" ? "Berhalangan hadir" : "Telah mengonfirmasi";
    }
    const status = document.createElement("div");
    status.className = "micro";
    status.textContent = wishDate(w.created_at);
    d.append(title, msg, status);
    return d;
  }
  // Tambahkan ucapan di bawah daftar tanpa menggambar ulang (posisi gulir tetap).
  function appendWishes(items) {
    const list = $("#wishes-list");
    list.querySelector(".wishes-loader")?.remove();
    items.filter(validWish).forEach((w) => list.append(wishElement(w)));
    updateWishesLoader();
    frame(updateWishesFade);
  }
  // Penanda di dasar daftar: "Memuat ucapan…" selama memuat lanjutan.
  function updateWishesLoader() {
    const list = $("#wishes-list");
    let loader = list.querySelector(".wishes-loader");
    if (!wishesHasMore) return loader?.remove();
    if (!loader) {
      loader = document.createElement("p");
      loader.className = "wishes-loader micro";
      list.append(loader);
    }
    loader.textContent = wishesLoading ? "Memuat ucapan…" : "Gulir untuk ucapan lainnya";
  }
  function attendanceChange() {
    const yes = $("#attendance").value === "yes";
    $("#pax").disabled = !yes;
    $("#pax").required = yes;
  }
  listen($("#attendance"), "change", attendanceChange);
  listen(
    $("#wish-message"),
    "input",
    () => {
      $("#message-count").textContent = $("#wish-message").value.length;
      hideFieldWarn($("#wish-message"));
    },
  );
  // Peringatan sendiri (bahasa Indonesia) di bawah kolom, hanya saat Kirim ditekan dengan kolom kosong.
  // Tooltip bawaan browser dimatikan lewat noValidate pada form.
  function showFieldWarn(field, message) {
    const wrap = field.closest(".clear-wrap") || field.parentElement;
    let tip = wrap.querySelector(".field-warn");
    if (!tip) {
      tip = document.createElement("p");
      tip.className = "field-warn";
      tip.id = field.id + "-warn";
      tip.setAttribute("role", "alert");
      wrap.append(tip);
    }
    tip.textContent = message;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", tip.id);
    field.focus();
  }
  function hideFieldWarn(field) {
    (field.closest(".clear-wrap") || field.parentElement).querySelector(".field-warn")?.remove();
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-describedby");
  }
  // Tombol × mengosongkan kolom nama/ucapan (tampil hanya bila kolom berisi, lewat CSS).
  $$(".clear-field").forEach((b) =>
    listen(b, "click", () => {
      const field = document.getElementById(b.dataset.clear);
      field.value = "";
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.focus();
    }),
  );
  // Contoh ucapan: isi kolom kosong (atau ganti contoh lain); tulisan tamu sendiri ditambah di belakang.
  const wishSuggestions = $$(".wish-chip").map((b) => b.dataset.wish);
  $$(".wish-chip").forEach((b) =>
    listen(b, "click", () => {
      const box = $("#wish-message");
      const now = box.value.trim();
      const text = !now || wishSuggestions.includes(now) ? b.dataset.wish : `${now} ${b.dataset.wish}`;
      box.value = text.slice(0, 500);
      hideFieldWarn(box);
      $("#message-count").textContent = box.value.length;
      box.focus();
    }),
  );
  // Ubah jawaban: setelah mengirim, browser menyimpan kunci rahasia dari server. Selama kunci
  // itu ada, kiriman berikutnya dari browser ini mengubah jawaban lama (bukan menambah baru).
  // Disimpan per nama link (?to= / ?kepada=), agar satu HP yang membuka dua undangan berbeda
  // (mis. suami & istri) punya konfirmasinya masing-masing. Link umum memakai simpanan bersama.
  const legacyRsvpKey = "rsvp-mine";
  const rsvpLink = (urlParams.get("kepada") || urlParams.get("to") || "").trim().toLowerCase();
  const rsvpKey = rsvpLink ? `${legacyRsvpKey}:${rsvpLink}` : legacyRsvpKey;
  const readRsvp = (key) => {
    try {
      const s = JSON.parse(localStorage.getItem(key) || "null");
      return s && s.id && s.token ? s : null;
    } catch {
      return null;
    }
  };
  // Simpanan lama (sebelum per link) tidak mencatat link-nya. Dipakai untuk link bernama hanya
  // bila nama yang diisi cocok dengan nama link (kata pertama sama), lalu dipindah ke kunci link itu.
  function legacyForLink() {
    const s = readRsvp(legacyRsvpKey);
    if (!s || s.link !== undefined) return null;
    const first = (v) => String(v || "").trim().toLowerCase().split(/\s+/)[0];
    return first(s.name) && first(s.name) === first(rsvpLink) ? s : null;
  }
  function savedRsvp() {
    const own = readRsvp(rsvpKey);
    if (own || !rsvpLink) return own;
    const legacy = legacyForLink();
    if (legacy) rememberRsvp(legacy);
    return legacy;
  }
  function rememberRsvp(r) {
    try {
      const { id, token, name, attendance, pax, message } = r;
      localStorage.setItem(rsvpKey, JSON.stringify({ id, token, name, attendance, pax, message, link: rsvpLink }));
    } catch {}
  }
  function showEditRsvp() {
    const saved = savedRsvp();
    if (!saved?.name) return;
    let box = $("#rsvp-edit");
    if (!box) {
      box = document.createElement("p");
      box.id = "rsvp-edit";
      box.className = "rsvp-edit small";
      const text = document.createElement("span");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "rsvp-edit-button";
      btn.className = "rsvp-edit-button";
      btn.textContent = "Ubah jawaban";
      listen(btn, "click", () => {
        const s = savedRsvp();
        if (!s) return;
        $("#guest-name").value = s.name;
        $("#attendance").value = s.attendance;
        if (s.attendance === "yes") $("#pax").value = String(s.pax || 1);
        attendanceChange();
        $("#wish-message").value = s.message || "";
        $("#message-count").textContent = $("#wish-message").value.length;
        $("#submit-label").textContent = "Simpan perubahan";
        $("#rsvp-status").textContent = "Ubah jawaban Anda, lalu tekan Simpan perubahan.";
        $("#wish-message").focus();
      });
      box.append(text, " ", btn);
      $("#rsvp-form").insertBefore(box, $("#rsvp-form .submit"));
    }
    box.firstChild.textContent = `Anda sudah mengisi konfirmasi atas nama ${saved.name}.`;
    $("#submit-label").textContent = "Simpan perubahan";
  }
  showEditRsvp();
  // Batas waktu RSVP: sebelum batas tampil keterangan tanggalnya; setelahnya form ditutup
  // (daftar ucapan tetap tampil). Server juga menolak kiriman setelah batas.
  function renderRsvpWindow(c) {
    const open = isRsvpOpen(c.rsvpDeadline);
    const label = rsvpDeadlineLabel(c.rsvpDeadline);
    const form = $("#rsvp-form");
    let closed = $("#rsvp-closed");
    if (!open && !closed) {
      closed = document.createElement("p");
      closed.id = "rsvp-closed";
      closed.className = "rsvp-closed";
      form.after(closed);
    }
    if (closed) {
      closed.textContent = `Konfirmasi kehadiran sudah ditutup pada ${label}. Terima kasih atas doa dan ucapan yang telah diberikan.`;
      closed.hidden = open;
    }
    form.style.display = open ? "" : "none";
  }
  let rsvpSending = false;
  listen($("#rsvp-form"), "submit", async (e) => {
    e.preventDefault();
    if (rsvpSending) return;
    if (!isRsvpOpen(WEDDING_CONFIG.rsvpDeadline)) return renderRsvpWindow(WEDDING_CONFIG);
    const name = $("#guest-name").value.trim();
    if (!name) return showFieldWarn($("#guest-name"), "Silakan isi nama Anda.");
    if (!$("#wish-message").value.trim())
      return showFieldWarn($("#wish-message"), "Silakan tuliskan doa & ucapan Anda.");
    const attendance = $("#attendance").value;
    const record = {
      name,
      attendance,
      pax: attendance === "yes" ? Number($("#pax").value) : 0,
      message: $("#wish-message").value.trim(),
      isNasution: forNasution,
      // Nama penerima undangan dari link (?kepada= / ?to=), kosong bila tidak ada.
      invitedTo: (urlParams.get("kepada") || urlParams.get("to") || "").trim().slice(0, 100),
      website: $("#rsvp-website")?.value || "",
    };
    const mine = savedRsvp();
    if (mine) Object.assign(record, { editId: mine.id, editToken: mine.token });
    const submit = $("#rsvp-form .submit"),
      label = $("#submit-label");
    rsvpSending = true;
    submit.disabled = true;
    label.textContent = "Mengirim…";
    try {
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Konfirmasi gagal dikirim. Silakan coba lagi.");
      if (validWish(data.wish)) {
        if (data.updated) {
          // Jawaban lama diganti di tempatnya (ucapan tidak muncul dobel).
          const i = (wishesCache || []).findIndex((w) => w.created_at === data.wish.created_at);
          if (i >= 0) wishesCache[i] = data.wish;
          else wishesCache = [data.wish, ...(wishesCache || [])];
        } else {
          wishesCache = [data.wish, ...(wishesCache || [])];
        }
      }
      renderWishes();
      if (data.editId && data.editToken) rememberRsvp({ ...record, id: data.editId, token: data.editToken });
      $("#wish-message").value = "";
      $("#message-count").textContent = "0";
      $("#rsvp-status").textContent = data.updated
        ? "Jawaban Anda sudah diperbarui. Terima kasih."
        : "Terima kasih, konfirmasi Anda sudah kami terima.";
      toast(data.updated ? "Jawaban Anda sudah diperbarui." : "Terima kasih. Konfirmasi Anda sudah terkirim.");
      showEditRsvp();
      updateRsvpNext();
    } catch (err) {
      $("#rsvp-status").textContent = err.message;
      toast(err.message);
    } finally {
      rsvpSending = false;
      submit.disabled = false;
      label.textContent = savedRsvp() ? "Simpan perubahan" : "Kirim";
    }
  });
  listen($("#guest-name"), "input", () => hideFieldWarn($("#guest-name")));
  // Nama dari link undangan langsung terisi di form (tetap bisa diubah tamu).
  const linkName = (urlParams.get("kepada") || urlParams.get("to") || "").trim().slice(0, 100);
  if (linkName && !savedRsvp() && !$("#guest-name").value) $("#guest-name").value = linkName;
  // Kolom ucapan terisi ucapan bawaan (pilihan pertama); tamu bisa langsung kirim, mengubah, atau memilih yang lain.
  if (!savedRsvp() && !$("#wish-message").value && wishSuggestions[0]) {
    $("#wish-message").value = wishSuggestions[0];
    $("#message-count").textContent = wishSuggestions[0].length;
  }
  // Setelah tamu mengonfirmasi hadir (dari browser ini): tombol simpan kalender & lihat lokasi.
  function updateRsvpNext() {
    const s = savedRsvp();
    $("#rsvp-next").hidden = !(s && s.attendance === "yes");
  }
  updateRsvpNext();
  // Tombol melayang "Konfirmasi Kehadiran": selalu tampil setelah sampul dibuka, seperti tombol musik.
  function updateRsvpFab() {
    const fab = $("#rsvp-fab");
    if (!fab) return;
    const show = opened && !document.documentElement.classList.contains("preview-mode");
    fab.classList.toggle("shown", show);
    fab.setAttribute("aria-hidden", String(!show));
    fab.tabIndex = show ? 0 : -1;
  }
  listen($("#open-invitation"), "click", updateRsvpFab);
  listen($("#rsvp-fab"), "click", (e) => {
    e.preventDefault();
    $("#rsvp").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $$("[data-close]").forEach((b) =>
    listen(b, "click", () => document.getElementById(b.dataset.close).close()),
  );
  $$("dialog").forEach((d) =>
    listen(d, "click", (e) => {
      if (e.target === d) {
        const r = d.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          d.close();
      }
    }),
  );
  function fillEditor() {
    for (const el of $("#editor-form").elements) {
      if (el.name && Object.hasOwn(WEDDING_CONFIG, el.name))
        el.value = WEDDING_CONFIG[el.name];
    }
    mediaDraft = {};
    $$('#editor input[type="file"]').forEach((i) => (i.value = ""));
    $("#editor-status").textContent = "";
    $("#music-file-note").textContent = WEDDING_CONFIG.music
      ? "Musik sudah tersedia. Unggah untuk menggantinya."
      : "Musik opsional; diputar setelah undangan dibuka.";
  }
  function readFile(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error("Berkas tidak dapat dibaca."));
      r.readAsDataURL(file);
    });
  }
  async function photoData(file) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
      throw new Error("Gunakan foto JPG, PNG, atau WebP.");
    if (file.size > 20 * 1024 * 1024)
      throw new Error("Maksimal 20 MB per foto.");
    const data = await readFile(file);
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => {
        const scale = Math.min(1, 1400 / Math.max(im.width, im.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(im.width * scale);
        canvas.height = Math.round(im.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#f5edda";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      im.onerror = () => reject(new Error("Format foto tidak dapat dibaca."));
      im.src = data;
    });
  }
  function queueUpload(task) {
    uploadQueue = uploadQueue.then(async () => {
      $("#editor-status").textContent = "Menyiapkan berkas…";
      try {
        await task();
        $("#editor-status").textContent =
          "Berkas siap. Klik Terapkan atau Unduh konfigurasi.";
      } catch (e) {
        $("#editor-status").textContent = e.message;
        toast(e.message);
      }
    });
  }
  ["bride", "groom", "cover", "hero"].forEach((role) =>
    listen($(`#upload-${role}`), "change", (e) => {
      const file = e.target.files[0];
      if (file)
        queueUpload(async () => {
          mediaDraft[role + "Photo"] = await photoData(file);
          mediaDraft[role + "PhotoDemo"] = false;
        });
    }),
  );
  listen($("#upload-gallery"), "change", (e) => {
    const files = [...e.target.files];
    if (files.length > 8) {
      toast("Maksimal 8 foto galeri. Delapan foto pertama akan digunakan.");
    }
    if (files.length)
      queueUpload(async () => {
        const all = [];
        for (const file of files.slice(0, 8)) all.push(await photoData(file));
        mediaDraft.gallery = all;
        mediaDraft.galleryDemo = false;
      });
  });
  listen($("#upload-music"), "change", (e) => {
    const file = e.target.files[0];
    if (file)
      queueUpload(async () => {
        if (file.size > 8 * 1024 * 1024)
          throw new Error("Musik maksimal 8 MB.");
        if (
          !["audio/mpeg", "audio/mp3"].includes(file.type) &&
          !file.name.toLowerCase().endsWith(".mp3")
        )
          throw new Error("Gunakan berkas MP3.");
        mediaDraft.music = await readFile(file);
      });
  });
  listen($("#clear-media"), "click", () =>
    queueUpload(async () => {
      mediaDraft = {
        bridePhoto: "",
        groomPhoto: "",
        coverPhoto: "",
        heroPhoto: "",
        storyPhoto1: "",
        storyPhoto2: "",
        storyPhoto3: "",
        gallery: [],
        music: "",
      };
      $$('#editor input[type="file"]').forEach((i) => (i.value = ""));
    }),
  );
  async function applyEditor() {
    await uploadQueue;
    const form = $("#editor-form");
    if (!form.reportValidity()) return false;
    const next = structuredClone(WEDDING_CONFIG);
    for (const el of form.elements) {
      if (el.name && Object.hasOwn(next, el.name))
        next[el.name] = el.value.trim();
    }
    if (
      next.akadEnd <= next.akadStart ||
      next.receptionEnd <= next.receptionStart
    ) {
      toast("Waktu selesai harus setelah waktu mulai pada hari yang sama.");
      return false;
    }
    if (!Number.isFinite(new Date(next.date + "T12:00:00+07:00").getTime())) {
      toast("Tanggal belum valid.");
      return false;
    }
    Object.assign(next, mediaDraft);
    if (mediaDraft.gallery) {
      ["storyPhoto1", "storyPhoto2", "storyPhoto3"].forEach((key, i) => {
        next[key] = mediaDraft.gallery[i] || mediaDraft.gallery[0] || "";
        next[key + "Demo"] = false;
      });
    }
    WEDDING_CONFIG = next;
    savedConfig = structuredClone(next);
    mediaDraft = {};
    render();
    $("#whatsapp-confirm").hidden = true;
    $("#rsvp-status").textContent = "";
    $("#editor-status").textContent =
      "Perubahan diterapkan. Unduh konfigurasi untuk menyimpannya sebagai file.";
    return true;
  }
  listen($("#editor-form"), "submit", async (e) => {
    e.preventDefault();
    if (await applyEditor()) toast("Undangan diperbarui.");
  });
  function htmlSafeJSON(value) {
    return JSON.stringify(value)
      .replace(/</g, "\\u003c")
      .replace(/>/g, "\\u003e")
      .replace(/&/g, "\\u0026");
  }
  listen($("#download-html"), "click", async () => {
    if (!(await applyEditor())) return;
    downloadBlob(
      new Blob([JSON.stringify(savedConfig, null, 2)], {
        type: "application/json",
      }),
      "wedding-config.json",
    );
    toast("Konfigurasi diunduh.");
  });
  // Media tambahan mengikuti posisi foto pada template referensi.
  let galleryIndex = 0;
  function refreshExtra() {
    const c = WEDDING_CONFIG;
    $$("[data-photo]").forEach((im) => {
      const key = im.dataset.photo;
      const src = c[key] || "";
      im.hidden = !src;
      if (src) im.src = src;
      else im.removeAttribute("src");
      im.classList.toggle("sample-photo", c[key + "Demo"] !== false);
    });
    ["bride", "groom"].forEach((role) => {
      const im = $(`#portrait-${role} img`);
      if (im)
        im.classList.toggle("sample-photo", c[role + "PhotoDemo"] !== false);
    });
    $$("#gallery-grid img").forEach((im) =>
      im.classList.toggle("sample-photo", c.galleryDemo !== false),
    );
    galleryIndex = 0;
    showGalleryPhoto();
    refreshModern();
    $("#live").hidden = false;
    renderLive(c);
    renderGalleryVideo(c);
  }
  function showGalleryPhoto() {
    const photos = WEDDING_CONFIG.gallery;
    const im = $("#gallery-stage-image");
    if (!photos.length) {
      im.hidden = true;
      $("#gallery-prev").hidden = true;
      $("#gallery-next").hidden = true;
      return;
    }
    galleryIndex = (galleryIndex + photos.length) % photos.length;
    im.hidden = false;
    im.src = photos[galleryIndex];
    im.classList.toggle("sample-photo", WEDDING_CONFIG.galleryDemo !== false);
    $("#gallery-prev").hidden = photos.length < 2;
    $("#gallery-next").hidden = photos.length < 2;
  }
  listen($("#gallery-prev"), "click", () => {
    galleryIndex--;
    showGalleryPhoto();
  });
  listen($("#gallery-next"), "click", () => {
    galleryIndex++;
    showGalleryPhoto();
  });
  listen($("#gallery-stage-image"), "click", () => openLightbox(galleryIndex));
  // Popup foto: geser kiri/kanan lewat tombol, swipe, atau panah keyboard.
  let lightboxIndex = 0;
  function showLightboxPhoto() {
    const photos = WEDDING_CONFIG.gallery;
    if (!photos.length) return;
    lightboxIndex = (lightboxIndex + photos.length) % photos.length;
    const im = $("#lightbox-image");
    im.src = photos[lightboxIndex];
    im.alt = `Momen ${WEDDING_CONFIG.bride} & ${WEDDING_CONFIG.groom}, foto ${lightboxIndex + 1}`;
    im.classList.toggle("sample-photo", WEDDING_CONFIG.galleryDemo !== false);
    const nav = photos.length < 2 && !galleryVideoId;
    $("#lightbox-prev").hidden = nav;
    $("#lightbox-next").hidden = nav;
    galleryViewed(`foto-${lightboxIndex + 1}`);
    // Urutan di galeri: video (bila ada) = 1, lalu foto-foto.
    const offset = galleryVideoId ? 1 : 0;
    $("#lightbox-count").textContent = `${lightboxIndex + 1 + offset} / ${photos.length + offset}`;
  }
  // Untuk pelacakan: foto/video galeri mana saja yang dilihat.
  function galleryViewed(name) {
    window.dispatchEvent(new CustomEvent("wedding:gallery", { detail: { name } }));
  }
  function openLightbox(i) {
    if (!WEDDING_CONFIG.gallery.length) return;
    lightboxIndex = i;
    showLightboxPhoto();
    if (!$("#lightbox").open) $("#lightbox").showModal();
  }
  function stepLightbox(d) {
    const n = WEDDING_CONFIG.gallery.length,
      next = lightboxIndex + d;
    if (galleryVideoId && (next < 0 || next >= n)) {
      $("#lightbox").close();
      openVideoLightbox();
      return;
    }
    lightboxIndex = next;
    showLightboxPhoto();
  }
  // Dari popup video ke foto pertama (kanan) atau foto terakhir (kiri).
  function videoToPhoto(d) {
    const n = WEDDING_CONFIG.gallery.length;
    if (!n) return;
    $("#video-lightbox").close();
    openLightbox(d > 0 ? 0 : n - 1);
  }
  listen($("#lightbox-prev"), "click", () => stepLightbox(-1));
  listen($("#lightbox-next"), "click", () => stepLightbox(1));
  listen($("#lightbox"), "keydown", (e) => {
    if (e.key === "ArrowLeft") stepLightbox(-1);
    else if (e.key === "ArrowRight") stepLightbox(1);
  });
  let swipeX = null,
    swipeY = null;
  listen($("#lightbox"), "touchstart", (e) => {
    swipeX = e.touches[0].clientX;
    swipeY = e.touches[0].clientY;
  }, { passive: true });
  listen($("#lightbox"), "touchend", (e) => {
    if (swipeX === null) return;
    const dx = e.changedTouches[0].clientX - swipeX,
      dy = e.changedTouches[0].clientY - swipeY;
    swipeX = swipeY = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) stepLightbox(dx < 0 ? 1 : -1);
  }, { passive: true });
  listen($("#gallery-grid"), "click", () =>
    $("#lightbox-image").classList.toggle(
      "sample-photo",
      WEDDING_CONFIG.galleryDemo !== false,
    ),
  );
  // Video pembuka 20 detik; kartu mempelai masuk mengikuti jeda pada sumber.
  const openingVideo = $("#opening-video");
  let openingTimer;
  listen($("#open-invitation"), "click", () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      $("#home").classList.add("motion-complete");
      openingVideo.hidden = true;
      return;
    }
    openingVideo.currentTime = 0;
    openingVideo.play().catch(() => {
      $("#home").classList.add("motion-complete");
      openingVideo.hidden = true;
    });
    clearTimeout(openingTimer);
    openingTimer = later(
      () => $("#home").classList.add("motion-complete"),
      10300,
    );
  });
  listen(openingVideo, "ended", () => {
    $("#home").classList.add("motion-complete");
    openingVideo.hidden = true;
  });
  listen(openingVideo, "error", () => {
    $("#home").classList.add("motion-complete");
    openingVideo.hidden = true;
  });
  // Photobooth lokal: kamera atau berkas foto, bingkai hijau, dan unduh JPEG.
  let cameraStream = null,
    boothSource = null,
    boothIsCamera = false;
  const cameraVideo = $("#camera-video"),
    boothCanvas = $("#booth-canvas");
  function stopCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      cameraStream = null;
    }
    cameraVideo.srcObject = null;
  }
  function resetBooth() {
    stopCamera();
    boothSource = null;
    cameraVideo.hidden = true;
    boothCanvas.hidden = true;
    $("#camera-empty").hidden = false;
    $("#camera-start").hidden = false;
    $("#camera-capture").hidden = true;
    $("#camera-retake").hidden = true;
    $("#booth-download").hidden = true;
    $("#booth-status").textContent = "";
  }
  listen($("#booth-open"), "click", () => {
    resetBooth();
    $("#booth").showModal();
  });
  listen($("#booth"), "close", stopCamera);
  listen($("#camera-start"), "click", async () => {
    $("#booth-status").textContent = "Menunggu izin kamera…";
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw new Error(
          "Kamera tidak tersedia di browser atau alamat ini. Gunakan pilihan foto.",
        );
      stopCamera();
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: {
            ideal: 1080,
          },
          height: {
            ideal: 1440,
          },
        },
        audio: false,
      });
      cameraVideo.srcObject = cameraStream;
      await cameraVideo.play();
      cameraVideo.hidden = false;
      boothCanvas.hidden = true;
      $("#camera-empty").hidden = true;
      $("#camera-start").hidden = true;
      $("#camera-capture").hidden = false;
      $("#camera-retake").hidden = true;
      $("#booth-download").hidden = true;
      $("#booth-status").textContent =
        "Kamera aktif. Tekan Ambil Foto jika sudah siap.";
    } catch (e) {
      stopCamera();
      $("#booth-status").textContent =
        e.name === "NotAllowedError"
          ? "Izin kamera belum diberikan. Anda tetap dapat memilih foto dari perangkat."
          : e.message;
    }
  });
  function loadImg(src) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error("Gambar belum dapat dibuka."));
      im.src = src;
    });
  }
  function cssImage(name) {
    const text = getComputedStyle(document.documentElement)
      .getPropertyValue(name)
      .trim();
    return text.replace(/^url\(["']?/, "").replace(/["']?\)$/, "");
  }
  function drawCover(ctx, img, x, y, w, h) {
    const sw = img.videoWidth || img.naturalWidth,
      sh = img.videoHeight || img.naturalHeight;
    const scale = Math.max(w / sw, h / sh);
    const dw = sw * scale,
      dh = sh * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  async function composeBooth(source, isCamera = false) {
    const ctx = boothCanvas.getContext("2d");
    const bg = await loadImg(cssImage("--cover"));
    const flower = await loadImg(cssImage("--bouquet"));
    ctx.clearRect(0, 0, 900, 1200);
    ctx.drawImage(bg, 0, 0, 900, 1200);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(78, 76, 744, 815, [350, 350, 12, 12]);
    ctx.clip();
    ctx.filter = $("#booth-filter").value;
    if (isCamera) {
      ctx.translate(900, 0);
      ctx.scale(-1, 1);
    }
    drawCover(ctx, source, 78, 76, 744, 815);
    ctx.restore();
    ctx.filter = "none";
    ctx.save();
    ctx.strokeStyle = "#35563a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(78, 76, 744, 815, [350, 350, 12, 12]);
    ctx.stroke();
    ctx.restore();
    ctx.drawImage(flower, 650, 35, 250, 415);
    ctx.save();
    ctx.translate(900, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(flower, 650, 35, 250, 415);
    ctx.restore();
    ctx.fillStyle = "#ffffffed";
    ctx.fillRect(120, 900, 660, 120);
    ctx.fillStyle = "#35563a";
    ctx.textAlign = "center";
    ctx.font = '36px "Playfair Display", Georgia';
    ctx.fillText(
      (WEDDING_CONFIG.groom + " & " + WEDDING_CONFIG.bride).slice(0, 40),
      450,
      949,
      620,
    );
    ctx.font = '21px "Cormorant Infant", Georgia';
    ctx.fillText(dateBindings().fullDate, 450, 984, 620);
    cameraVideo.hidden = true;
    boothCanvas.hidden = false;
    $("#camera-empty").hidden = true;
    $("#camera-capture").hidden = true;
    $("#camera-retake").hidden = false;
    $("#booth-download").hidden = false;
    $("#camera-start").hidden = true;
    $("#booth-status").textContent =
      "Foto siap diunduh. Foto tidak dikirim ke server.";
  }
  listen($("#camera-capture"), "click", async () => {
    if (!cameraVideo.videoWidth) return;
    const snap = document.createElement("canvas");
    snap.width = cameraVideo.videoWidth;
    snap.height = cameraVideo.videoHeight;
    snap.getContext("2d").drawImage(cameraVideo, 0, 0);
    boothSource = await loadImg(snap.toDataURL("image/jpeg", 0.95));
    boothIsCamera = true;
    stopCamera();
    await composeBooth(boothSource, true);
  });
  listen($("#camera-retake"), "click", () => {
    resetBooth();
    $("#booth-upload").value = "";
  });
  listen($("#booth-upload"), "change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      stopCamera();
      boothSource = await loadImg(await photoData(file));
      boothIsCamera = false;
      await composeBooth(boothSource, false);
    } catch (err) {
      $("#booth-status").textContent = err.message;
    }
  });
  listen($("#booth-filter"), "change", async () => {
    cameraVideo.style.filter = $("#booth-filter").value;
    if (boothSource) await composeBooth(boothSource, boothIsCamera);
  });
  listen($("#booth-download"), "click", () =>
    boothCanvas.toBlob(
      (blob) => {
        if (blob)
          downloadBlob(
            blob,
            "photobooth-" +
              WEDDING_CONFIG.groom +
              "-" +
              WEDDING_CONFIG.bride +
              ".jpg",
          );
      },
      "image/jpeg",
      0.94,
    ),
  );
  listen(document, "visibilitychange", () => {
    if (document.hidden && cameraStream) {
      resetBooth();
      $("#booth-status").textContent =
        "Kamera dihentikan saat halaman tidak aktif.";
    }
  });

  // Olive: pemutar disiapkan sebelum tombol pembuka ditekan.
  let ytPlayer=null,ytReady=false,ytPlaying=false,ytPendingPlay=false,ytLoading=false;
  let activeYouTubeId='',ytLoadTimer,ytPlayTimer;
  function youtubeId(url){try{const u=new URL(url);const host=u.hostname.replace(/^www\./,'');if(host==='youtu.be')return /^[-\w]{11}$/.test(u.pathname.slice(1))?u.pathname.slice(1):'';if(['youtube.com','m.youtube.com'].includes(host)){const id=u.searchParams.get('v')||u.pathname.split('/').pop();return /^[-\w]{11}$/.test(id)?id:'';}}catch{}return '';}
  function soundtrackStatus(text){document.body.dataset.musicStatus=text;}
  function musicHelp(message,show=true){$('#music-help-text').textContent=message;$('#music-help').hidden=!show||!opened;}
  function setSoundState(state,message){document.body.dataset.musicState=state;if(message)soundtrackStatus(message);}
  function updateSoundtrackButton(){
   const local=!!WEDDING_CONFIG.music;const playing=local?!music.paused&&!music.muted:ytPlaying;
   $('#sound-button').hidden=!opened;$('#sound-button').classList.toggle('playing',playing);
   $('#sound-button').setAttribute('aria-pressed',String(playing));$('#sound-button').setAttribute('aria-label',playing?'Jeda musik':'Putar musik');
   $('#sound-icon').setAttribute('href',playing?'#i-pause':'#i-play-solo');$('#sound-button').title=playing?'Jeda musik':'Putar musik';
   if(playing){$('#music-help').hidden=true;document.body.dataset.musicState='playing';}
  }
  function refreshModern(){
   const c=WEDDING_CONFIG,id=youtubeId(c.youtubeUrl||'');
   if(ytPlayer&&activeYouTubeId!==id){try{ytPlayer.destroy();}catch{}ytPlayer=null;ytReady=false;ytPlaying=false;ytLoading=false;$('#youtube-container').innerHTML='<div id="youtube-player" class="yt-idle"><svg class="icon"><use href="#i-music"/></svg><span>Musik untuk menemani cerita kami.</span></div>';}
   activeYouTubeId=id;
   if(c.music){if(ytReady&&ytPlayer)ytPlayer.pauseVideo();soundtrackStatus('MP3 sudah menyatu dengan undangan. Tekan Putar lagu untuk memulainya.');}
   else if(!id)soundtrackStatus('Tambahkan tautan YouTube atau pilih MP3.');
   else if(location.protocol==='file:')setSoundState('local-file','YouTube belum dapat diputar dari file HTML langsung. Buka melalui MULAI-OLIVE.cmd pada paket pratinjau, atau pilih MP3 agar musik menyatu di HTML.');
   else if(!ytLoading&&!ytReady)soundtrackStatus('Musik akan dimulai saat undangan dibuka. Jika belum terdengar, tekan Putar musik.');
   updateSoundtrackButton();
  }
  function startReadyYouTube(){
   if(!ytReady||!ytPlayer)return;
   clearTimeout(ytPlayTimer);ytPendingPlay=false;setSoundState('starting','Memulai lagu…');
   ytPlayer.unMute();ytPlayer.setVolume(70);ytPlayer.playVideo();
   ytPlayTimer=later(()=>{if(!ytPlaying){setSoundState('needs-tap','Tekan Aktifkan musik untuk memulai suara.');musicHelp('Musik belum aktif. Tekan tombol di bawah untuk memulai suara.');}},4500);
  }
  function createYouTubePlayer(){
   if(ytPlayer||!activeYouTubeId||WEDDING_CONFIG.music||location.protocol==='file:')return;
   const vars={playsinline:1,controls:1,rel:0,loop:1,playlist:activeYouTubeId,autoplay:0};
   if(['http:','https:'].includes(location.protocol))vars.origin=location.origin;
   ytPlayer=new YT.Player('youtube-player',{width:'100%',height:'200',videoId:activeYouTubeId,playerVars:vars,events:{
    onReady(event){clearTimeout(ytLoadTimer);ytReady=true;ytLoading=false;event.target.setVolume(70);const iframe=event.target.getIframe();iframe.setAttribute('allow','autoplay; encrypted-media; picture-in-picture; fullscreen');iframe.setAttribute('referrerpolicy','strict-origin-when-cross-origin');setSoundState('ready','Musik siap. Buka undangan atau tekan Putar lagu.');if(ytPendingPlay)startReadyYouTube();updateSoundtrackButton();},
    onStateChange(event){if([1,2].includes(event.data))clearTimeout(ytPlayTimer);ytPlaying=event.data===1;if(ytPlaying){const muted=event.target.isMuted(),volume=event.target.getVolume();if(muted||volume===0){ytPlaying=false;setSoundState('muted','Pemutar masih bisu. Tekan Aktifkan musik.');musicHelp('Pemutar masih dalam kondisi bisu. Tekan Aktifkan musik.');}else setSoundState('playing','Lagu sedang diputar · volume '+volume+'%.');}else if(event.data===2)setSoundState('paused','Musik dijeda. Tekan Putar musik untuk melanjutkan.');else if(event.data===3)setSoundState('buffering','Lagu sedang dimuat…');updateSoundtrackButton();},
    onAutoplayBlocked(){clearTimeout(ytPlayTimer);ytPendingPlay=false;ytPlaying=false;setSoundState('needs-tap','Browser meminta satu ketukan lagi untuk memulai musik.');musicHelp('Browser menahan pemutaran otomatis. Tekan Aktifkan musik.');updateSoundtrackButton();},
    onError(event){clearTimeout(ytLoadTimer);clearTimeout(ytPlayTimer);ytPlaying=false;ytLoading=false;document.body.dataset.musicError=String(event.data);const msg=event.data===153?'YouTube memerlukan halaman dari server atau hosting. Gunakan pembuka MULAI-OLIVE.cmd pada paket pratinjau, atau pilih MP3.':'YouTube belum dapat memutar lagu ini. Coba tombol putar pada pemutar, atau pilih MP3.';setSoundState('error',msg);musicHelp(msg);updateSoundtrackButton();}
   }});
  }
  window.onYouTubeIframeAPIReady=createYouTubePlayer;
  function prepareYouTube(play=false){
   if(WEDDING_CONFIG.music||!activeYouTubeId)return;
   if(location.protocol==='file:'){const msg='Untuk musik YouTube, buka lewat MULAI-OLIVE.cmd pada paket pratinjau. Anda juga bisa memilih MP3 agar lagu menyatu di HTML.';setSoundState('local-file',msg);musicHelp(msg);return;}
   ytPendingPlay=ytPendingPlay||play;
   if(ytReady&&ytPlayer){if(play)startReadyYouTube();return;}
   if(window.YT?.Player){createYouTubePlayer();return;}
   if(ytLoading)return;ytLoading=true;setSoundState('loading','Menyiapkan lagu…');
   let script=$('#youtube-api');if(!script){script=document.createElement('script');script.id='youtube-api';script.src='https://www.youtube.com/iframe_api';script.async=true;script.onerror=()=>{clearTimeout(ytLoadTimer);script.remove();ytLoading=false;setSoundState('error','Pemutar belum terhubung. Periksa internet, lalu tekan Aktifkan musik.');musicHelp('Pemutar belum terhubung. Coba lagi atau pilih MP3.');};document.head.append(script);}
   clearTimeout(ytLoadTimer);ytLoadTimer=later(()=>{if(!ytReady){ytLoading=false;setSoundState('needs-tap','Pemutar belum siap. Tekan Aktifkan musik untuk mencoba lagi.');musicHelp('Lagu belum berhasil dimuat. Tekan Aktifkan musik atau pilih MP3.');}},12000);
  }
  function playLocalMusic(){music.muted=false;music.volume=.7;music.play().then(()=>{setSoundState('playing','Musik MP3 sedang diputar.');musicHelp('',false);updateSoundtrackButton();}).catch(()=>{setSoundState('needs-tap','Tekan Aktifkan musik untuk memutar MP3.');musicHelp('MP3 siap. Tekan Aktifkan musik untuk memulai suara.');});}
  function toggleSoundtrack(){
   if(WEDDING_CONFIG.music){if(music.paused||music.muted)playLocalMusic();else{music.pause();setSoundState('paused','Musik dijeda.');}return;}
   if(!activeYouTubeId){musicHelp('Tautan musik belum diisi. Anda dapat memilih MP3.');return;}
   if(ytReady&&ytPlayer&&ytPlaying)ytPlayer.pauseVideo();else prepareYouTube(true);
  }
  listen($('#music-retry'),'click',()=>{if(WEDDING_CONFIG.music)playLocalMusic();else prepareYouTube(true);});
  listen($('#music-dismiss'),'click',()=>$('#music-help').hidden=true);
  listen($('#music-choose'),'click',()=>$('#quick-music').click());
  listen($('#quick-music'),'change',async e=>{
   const file=e.target.files[0];if(!file)return;
   try{if(file.size>12*1024*1024)throw new Error('Pilih MP3 berukuran maksimal 12 MB.');if(!file.name.toLowerCase().endsWith('.mp3')&&!['audio/mpeg','audio/mp3'].includes(file.type))throw new Error('Gunakan berkas MP3.');
   if(ytReady&&ytPlayer)ytPlayer.pauseVideo();WEDDING_CONFIG.music=await readFile(file);savedConfig=structuredClone(WEDDING_CONFIG);render();playLocalMusic();toast('Lagu ditambahkan. Simpan konfigurasi untuk menyertakannya.');
   }catch(err){musicHelp(err.message);}
  });
  listen($('#open-invitation'),'click',()=>{updateSoundtrackButton();if(WEDDING_CONFIG.music)playLocalMusic();else if(!document.documentElement.classList.contains('preview-mode'))prepareYouTube(true);});
  listen(music,'play',()=>{if(ytReady&&ytPlayer)ytPlayer.pauseVideo();updateSoundtrackButton();});listen(music,'pause',updateSoundtrackButton);
  listen(document,'visibilitychange',()=>{if(document.hidden&&ytReady&&ytPlayer)ytPlayer.pauseVideo();});
  listen($("#gallery-video"), "click", () => openVideoLightbox());
  listen($("#video-prev"), "click", () => videoToPhoto(-1));
  listen($("#video-next"), "click", () => videoToPhoto(1));
  listen($("#video-lightbox"), "keydown", (e) => {
    if (e.key === "ArrowLeft") videoToPhoto(-1);
    else if (e.key === "ArrowRight") videoToPhoto(1);
  });
  function openVideoLightbox() {
    if (!galleryVideoId) return;
    const hasPhotos = WEDDING_CONFIG.gallery.length > 0;
    $("#video-prev").hidden = !hasPhotos;
    $("#video-next").hidden = !hasPhotos;
    galleryViewed("video");
    $("#video-count").textContent = `1 / ${WEDDING_CONFIG.gallery.length + 1}`;
    $("#gallery-video-frame").setAttribute(
      "src",
      `https://www.youtube-nocookie.com/embed/${galleryVideoId}?rel=0&playsinline=1&autoplay=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`,
    );
    // Ingat apakah musik sedang berputar, supaya bisa dilanjutkan saat popup ditutup.
    resumeMusicAfterVideo = WEDDING_CONFIG.music
      ? !music.paused && !music.muted
      : ytPlaying;
    pauseSoundtrack();
    if (!$("#video-lightbox").open) $("#video-lightbox").showModal();
  }
  // Video berhenti saat popup ditutup; musik latar dilanjutkan bila tadi sedang berputar.
  let resumeMusicAfterVideo = false;
  listen($("#video-lightbox"), "close", () => {
    $("#gallery-video-frame").removeAttribute("src");
    if (!resumeMusicAfterVideo) return;
    resumeMusicAfterVideo = false;
    if (WEDDING_CONFIG.music) playLocalMusic();
    else if (ytReady && ytPlayer) ytPlayer.playVideo();
  });
  // Saat video YouTube di Galeri/Live diputar, musik latar dijeda.
  function pauseSoundtrack(){
   if(!music.paused)music.pause();
   if(ytReady&&ytPlayer&&ytPlaying)ytPlayer.pauseVideo();
  }
  const embedFrames=()=>[$('#gallery-video-frame'),$('#live-frame')].filter(Boolean);
  embedFrames().forEach(f=>listen(f,'load',()=>{
   try{f.contentWindow.postMessage(JSON.stringify({event:'listening',id:f.id,channel:'widget'}),'*');}catch{}
  }));
  listen(window,'message',e=>{
   if(!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin))return;
   if(!embedFrames().some(f=>f.contentWindow===e.source))return;
   let d;try{d=typeof e.data==='string'?JSON.parse(e.data):e.data;}catch{return;}
   const state=d?.event==='onStateChange'?d.info:d?.event==='infoDelivery'?d.info?.playerState:undefined;
   if(state===1)pauseSoundtrack();
   // Untuk pelacak progres video (25/50/75/100%).
   if(d?.event==='infoDelivery'||d?.event==='onStateChange')
    window.dispatchEvent(new CustomEvent('wedding:video',{detail:{frame:embedFrames().find(f=>f.contentWindow===e.source)?.id,state,currentTime:d.info?.currentTime,duration:d.info?.duration}}));
  });
  function applyPreviewMode() {
    const mode = new URLSearchParams(location.search).get("preview");
    if (!["cover", "acara", "mempelai", "rsvp"].includes(mode)) return;
    document.documentElement.classList.add("preview-mode", "no-motion");
    $$(".reveal").forEach((el) => el.classList.add("visible"));
    if (mode === "cover") return;
    $("#cover").hidden = true;
    $("#cover").inert = true;
    $("#invitation").inert = false;
    document.body.classList.remove("locked");
    $("#home").classList.add("motion-complete");
    $("#opening-video").hidden = true;
    $("#opening-video").pause();
    frame(() =>
      document.getElementById(mode).scrollIntoView({
        behavior: "instant",
        block: "start",
      }),
    );
  }
  render();
  applyThankYouCover();
  attendanceChange();
  loadWishes();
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
  every(updateCountdown, 1000);
  applyPreviewMode();
  if (!new URLSearchParams(location.search).has("preview") && !WEDDING_CONFIG.music)
    prepareYouTube(false);
  if (new URLSearchParams(location.search).get("edit") === "1") {
    fillEditor();
    $("#editor").showModal();
  }
  return () => {
    controller.abort();
    timers.forEach(clearTimeout);
    intervals.forEach(clearInterval);
    frames.forEach(cancelAnimationFrame);
    observers.forEach((o) => o.disconnect());
    stopCamera();
    music.pause();
    openingVideo.pause();
    if (ytPlayer) {
      try { ytPlayer.destroy(); } catch {}
    }
    if (window.onYouTubeIframeAPIReady === createYouTubePlayer)
      delete window.onYouTubeIframeAPIReady;
    document.getElementById("youtube-api")?.remove();
    document.documentElement.classList.remove(
      "js",
      "preview-mode",
      "no-motion",
    );
    document.body.classList.remove("locked");
  };
}
