"use client";

import { type KeyboardEvent, type ReactNode, type RefObject, type TouchEvent, useEffect, useRef, useState } from "react";
import { useInvitation } from "@/components/invitation/context";
import { Photo } from "@/components/invitation/photo";
import { useReveal } from "@/components/invitation/reveal";
import type { WeddingConfig } from "@/lib/invitation/config";
import { safeUrl, youtubeEmbed, youtubeVideoId } from "@/lib/invitation/links";
import type { Soundtrack } from "@/components/invitation/soundtrack";

// Galeri tampil maksimal 9 kotak; kotak ke-9 jadi tombol "Lihat lainnya".
const LIMIT = 9;

export function Gallery() {
  const { config, openPhoto, openVideo } = useInvitation();
  const [expanded, setExpanded] = useState(false);
  const [headReveal, headRef] = useReveal();
  const [videoReveal, videoRef] = useReveal();
  const [gridReveal, gridRef] = useReveal();
  const photos = config.gallery;
  const videoId = youtubeVideoId(config.galleryVideoUrl);
  const collapsed = !expanded && photos.length > LIMIT;
  const shown = collapsed ? photos.slice(0, LIMIT) : photos;
  const alt = (i: number) => `Momen ${config.bride} & ${config.groom}, foto ${i + 1}`;
  return (
    <section className="section gallery" id="galeri">
      <div className={headReveal} ref={headRef}>
        <h2>
          <span>{"Galeri"}</span>
        </h2>
      </div>
      {videoId && (
        <button
          type="button"
          className={`gallery-video ${videoReveal}`}
          id="gallery-video"
          aria-label="Putar video prewedding"
          ref={videoRef}
          onClick={openVideo}
        >
          <Photo
            fade={false}
            id="gallery-video-thumb"
            src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
            alt="Video prewedding Pipit dan Alwi"
            loading="lazy"
          />
          <span className="video-play" aria-hidden="true">
            {"Putar Video"}
          </span>
        </button>
      )}
      <div className={`gallery-grid ${gridReveal}`} id="gallery-grid" ref={gridRef}>
        {shown.map((src, i) => {
          const more = collapsed && i === LIMIT - 1;
          return (
            <button
              key={src}
              type="button"
              className={more ? "gallery-tile gallery-more" : "gallery-tile"}
              aria-label={more ? `Lihat ${photos.length - i} foto lainnya` : `Buka foto ${i + 1}`}
              onClick={() => (more ? setExpanded(true) : openPhoto(i))}
            >
              <Photo src={src} alt={alt(i)} loading="lazy" />
              {more && (
                <span className="gallery-more-label">
                  <strong>{`+${photos.length - i}`}</strong>
                  <span>{"Lihat lainnya"}</span>
                </span>
              )}
              <span className="tile-number">{String(i + 1).padStart(2, "0")}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// <dialog> modal: ditutup lewat tombol ×, Esc, atau klik di luar kotaknya.
function Modal({
  dialogRef,
  className,
  label,
  closeLabel,
  onClose,
  onKeyDown,
  children,
  ...rest
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  className: string;
  id: string;
  label: string;
  closeLabel: string;
  onClose?: () => void;
  onKeyDown?: (e: KeyboardEvent) => void;
  onTouchStart?: (e: TouchEvent) => void;
  onTouchEnd?: (e: TouchEvent) => void;
  children: ReactNode;
}) {
  return (
    <dialog
      ref={dialogRef}
      className={className}
      aria-label={label}
      onClose={onClose}
      onKeyDown={onKeyDown}
      onClick={(e) => {
        const d = e.currentTarget;
        if (e.target !== d) return;
        const r = d.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
      }}
      {...rest}
    >
      <button className="close-dialog" aria-label={closeLabel} onClick={() => dialogRef.current?.close()}>
        {"×"}
      </button>
      {children}
    </dialog>
  );
}

// Untuk pelacakan: foto/video galeri mana saja yang dilihat.
const galleryViewed = (name: string) => window.dispatchEvent(new CustomEvent("wedding:gallery", { detail: { name } }));

// Popup foto & video galeri. Urutannya: video (bila ada) = 1, lalu foto-foto; geser lewat
// tombol, swipe, atau panah keyboard, dan bisa menyeberang antara video dan foto.
export function useGalleryViewer(config: WeddingConfig, soundtrack: Soundtrack) {
  const photoDialog = useRef<HTMLDialogElement>(null);
  const videoDialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  // Indeks terbaru dibaca langsung (bukan dari render terakhir) agar klik beruntun tetap tepat.
  const current = useRef(0);
  const [videoSrc, setVideoSrc] = useState("");
  const resumeMusic = useRef(false);
  const photos = config.gallery;
  const n = photos.length;
  const videoId = youtubeVideoId(config.galleryVideoUrl);

  const openPhoto = (i: number) => {
    if (!n) return;
    const next = (i + n) % n;
    current.current = next;
    setIndex(next);
    galleryViewed(`foto-${next + 1}`);
    if (!photoDialog.current?.open) photoDialog.current?.showModal();
  };
  const openVideo = () => {
    if (!videoId) return;
    galleryViewed("video");
    setVideoSrc(youtubeEmbed(videoId, true));
    // Musik latar dijeda selama video, lalu dilanjutkan saat popup ditutup.
    resumeMusic.current = soundtrack.pause();
    if (!videoDialog.current?.open) videoDialog.current?.showModal();
  };
  const stepPhoto = (d: number) => {
    const next = current.current + d;
    if (videoId && (next < 0 || next >= n)) {
      photoDialog.current?.close();
      openVideo();
    } else openPhoto(next);
  };
  const videoToPhoto = (d: number) => {
    if (!n) return;
    videoDialog.current?.close();
    openPhoto(d > 0 ? 0 : n - 1);
  };
  const arrows = (step: (d: number) => void) => (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
  };
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const offset = videoId ? 1 : 0;

  const dialogs = (
    <>
      <Modal
        dialogRef={photoDialog}
        className="lightbox"
        id="lightbox"
        label="Foto galeri"
        closeLabel="Tutup foto"
        onKeyDown={arrows(stepPhoto)}
        onTouchStart={(e) => (swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s) return;
          const dx = e.changedTouches[0].clientX - s.x,
            dy = e.changedTouches[0].clientY - s.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) stepPhoto(dx < 0 ? 1 : -1);
        }}
      >
        <Photo id="lightbox-image" src={n ? photos[index] : undefined} alt={n ? `Momen ${config.bride} & ${config.groom}, foto ${index + 1}` : ""} loading="lazy" />
        <button className="lightbox-nav prev" id="lightbox-prev" aria-label="Foto sebelumnya" hidden={n < 2 && !videoId} onClick={() => stepPhoto(-1)}>
          {"‹"}
        </button>
        <button className="lightbox-nav next" id="lightbox-next" aria-label="Foto berikutnya" hidden={n < 2 && !videoId} onClick={() => stepPhoto(1)}>
          {"›"}
        </button>
        <div className="photo-view-caption" id="lightbox-count" aria-live="polite">
          {`${index + 1 + offset} / ${n + offset}`}
        </div>
      </Modal>
      <Modal
        dialogRef={videoDialog}
        className="lightbox video-lightbox"
        id="video-lightbox"
        label="Video prewedding"
        closeLabel="Tutup video"
        onKeyDown={arrows(videoToPhoto)}
        onClose={() => {
          setVideoSrc("");
          if (resumeMusic.current) soundtrack.resume();
          resumeMusic.current = false;
        }}
      >
        <div className="video-lightbox-frame">
          <EmbedFrame
            id="gallery-video-frame"
            title="Video Prewedding Pipit dan Alwi"
            src={videoSrc}
          />
        </div>
        <button className="lightbox-nav prev" id="video-prev" aria-label="Foto sebelumnya" hidden={!n} onClick={() => videoToPhoto(-1)}>
          {"‹"}
        </button>
        <button className="lightbox-nav next" id="video-next" aria-label="Foto berikutnya" hidden={!n} onClick={() => videoToPhoto(1)}>
          {"›"}
        </button>
        <div className="photo-view-caption" id="video-count">
          {`1 / ${n + 1}`}
        </div>
      </Modal>
    </>
  );
  return { openPhoto, openVideo, dialogs };
}

// Iframe YouTube yang dipantau statusnya (musik latar dijeda saat video diputar).
export function EmbedFrame({ src, ...rest }: { id: string; title: string; src: string; loading?: "lazy" }) {
  const { embedRef } = useInvitation();
  return (
    <iframe
      ref={embedRef}
      {...rest}
      src={src || undefined}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
      onLoad={(e) => {
        try {
          e.currentTarget.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: rest.id, channel: "widget" }), "*");
        } catch {}
      }}
    ></iframe>
  );
}

// YouTube Live tampil sebagai pratinjau video; tautan lain tetap berupa tombol.
export function Live() {
  const { config } = useInvitation();
  const [reveal, ref] = useReveal();
  const [src, setSrc] = useState("");
  const url = safeUrl(config.liveUrl);
  const id = youtubeVideoId(url);
  // Alamat sematan memakai origin halaman, jadi baru disusun di browser.
  useEffect(() => setSrc(id ? youtubeEmbed(id) : ""), [id]);
  return (
    <section className="section live" id="live">
      <div className={reveal} ref={ref}>
        <h2>{"Live Streaming"}</h2>
        <p>{"Dan ikuti prosesi pernikahan kami melalui tautan berikut."}</p>
        {id && (
          <div className="live-video" id="live-video">
            <EmbedFrame id="live-frame" title="Live Streaming Pernikahan" loading="lazy" src={src} />
          </div>
        )}
        {url && !id && (
          <a className="btn" id="live-link" href={url} target="_blank" rel="noopener noreferrer">
            {"◎ LIVE INSTAGRAM"}
          </a>
        )}
        {!url && <p className="small">{"Tautan siaran langsung akan ditambahkan."}</p>}
      </div>
      {id && (
        <a className="btn live-youtube-link" id="live-youtube" href={url} target="_blank" rel="noopener noreferrer">
          <svg className="icon" aria-hidden="true">
            <use href="#i-play"></use>
          </svg>
          {"Tonton di YouTube"}
        </a>
      )}
    </section>
  );
}
