"use client";

import { type KeyboardEvent, type ReactNode, type RefObject, type TouchEvent, useRef, useState } from "react";
import { useInvitation } from "@/components/invitation/context";
import { Photo } from "@/components/invitation/photo";
import { useReveal } from "@/components/invitation/reveal";
import type { WeddingConfig } from "@/lib/invitation/config";
import { safeUrl, youtubeEmbed, youtubeVideoId } from "@/lib/invitation/links";
import type { Soundtrack } from "@/components/invitation/soundtrack";
import { Icon } from "@/components/invitation/icons";
import { button } from "@/components/invitation/ui";
import { cn } from "@/lib/cn";
import { useHydrated } from "@/lib/use-client-value";

// Galeri tampil maksimal 9 kotak; kotak ke-9 jadi tombol "Lihat lainnya".
const LIMIT = 9;
// Foto mengisi bingkai dan sedikit membesar saat bingkainya disorot.
const zoomImage = "absolute inset-0 size-full object-cover transition-transform duration-600 group-hover:scale-[1.03]";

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
    <section className="section bg-[#fbfcf7] px-(--card-gutter) pt-[45px] pb-[35px]" id="galeri">
      <div className={headReveal} ref={headRef}>
        <h2 className="m-0 mb-[25px] text-center font-heading text-[43px] leading-[1.2] tracking-[-1px]">
          <span className="m-0 inline not-italic">{"Galeri"}</span>
        </h2>
      </div>
      {videoId && (
        <button
          type="button"
          className={cn(
            videoReveal,
            "group relative mx-0 mt-6 mb-3.5 block aspect-video w-full cursor-pointer overflow-hidden rounded-[6px_35px] border-0 bg-[#1f2a1f] p-0 shadow-[0_10px_28px_#304c3526]",
          )}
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
            className={zoomImage}
          />
          <span
            className="absolute right-3.5 bottom-3.5 flex h-[34px] items-center rounded-[999px] bg-[#ffffffe0] py-0 pr-3.5 pl-8 font-body text-[12px] font-semibold text-[#304c35] shadow-[0_6px_18px_#0003] backdrop-blur-[6px] after:absolute after:top-1/2 after:left-3.5 after:-translate-y-1/2 after:border-y-[6px] after:border-r-0 after:border-l-[10px] after:border-solid after:border-[#0000_#0000_#0000_#304c35] after:content-['']"
            aria-hidden="true"
          >
            {"Putar Video"}
          </span>
        </button>
      )}
      <div className={cn(gridReveal, "m-0 grid grid-cols-3 gap-2")} id="gallery-grid" ref={gridRef}>
        {shown.map((src, i) => {
          const more = collapsed && i === LIMIT - 1;
          return (
            <button
              key={src}
              type="button"
              className="group photo-spinner relative h-[135px] min-h-[135px] overflow-hidden rounded-[5px_15px] border-0 bg-[#d8dfcc] p-0 text-(--green) max-[450px]:h-[120px] max-[450px]:min-h-[120px]"
              aria-label={more ? `Lihat ${photos.length - i} foto lainnya` : `Buka foto ${i + 1}`}
              onClick={() => (more ? setExpanded(true) : openPhoto(i))}
            >
              <Photo src={src} alt={alt(i)} loading="lazy" className={cn(zoomImage, "group-hover:scale-[1.04]")} />
              {more && (
                <span className="absolute inset-0 z-[2] flex flex-col items-center justify-center gap-0.5 bg-[#1f2a1fa6] text-center font-body text-(--cream,#fffdf4)">
                  <strong className="text-[24px] leading-[1.1] font-semibold">{`+${photos.length - i}`}</strong>
                  <span className="text-[11px] tracking-[.04em]">{"Lihat lainnya"}</span>
                </span>
              )}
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
  className?: string;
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
      className={cn(
        "photo-spinner max-h-[88vh] w-[650px] max-w-[calc(100vw-24px)] rounded-[22px] border-0 bg-[#263a27] p-0 text-(--ink) shadow-[0_25px_100px_#0004]",
        "backdrop:bg-[#1c2c20b8] backdrop:backdrop-blur-[5px]",
        className,
      )}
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
      <button
        className="absolute top-3 right-3 z-[3] size-[35px] rounded-[50%] border border-solid border-(--line) bg-(--paper) text-[24px] leading-none text-inherit"
        aria-label={closeLabel} onClick={() => dialogRef.current?.close()}>
        {"×"}
      </button>
      {children}
    </dialog>
  );
}

const navButton =
  "absolute top-[calc(50%-22px)] z-[2] grid size-[38px] -translate-y-1/2 cursor-pointer place-items-center rounded-[50%] border-0 bg-[#ffffffc7] px-0 pt-0 pb-[3px] text-[24px] leading-none text-[#263a27] backdrop-blur-[8px] [&[hidden]]:hidden";
const caption = "p-3 text-center font-body text-[11px] text-(--cream)";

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
  const arrows = (e: KeyboardEvent, step: (d: number) => void) => {
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
  };
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const offset = videoId ? 1 : 0;

  const dialogs = (
    <>
      <Modal
        dialogRef={photoDialog}
        id="lightbox"
        label="Foto galeri"
        closeLabel="Tutup foto"
        onKeyDown={(e) => arrows(e, stepPhoto)}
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
        <Photo id="lightbox-image" className="m-auto max-h-[76vh] max-w-full object-contain" src={n ? photos[index] : undefined} alt={n ? `Momen ${config.bride} & ${config.groom}, foto ${index + 1}` : ""} loading="lazy" />
        <button className={cn(navButton, "left-3")} id="lightbox-prev" aria-label="Foto sebelumnya" hidden={n < 2 && !videoId} onClick={() => stepPhoto(-1)}>
          {"‹"}
        </button>
        <button className={cn(navButton, "right-3")} id="lightbox-next" aria-label="Foto berikutnya" hidden={n < 2 && !videoId} onClick={() => stepPhoto(1)}>
          {"›"}
        </button>
        <div className={caption} id="lightbox-count" aria-live="polite">
          {`${index + 1 + offset} / ${n + offset}`}
        </div>
      </Modal>
      <Modal
        dialogRef={videoDialog}
        className="w-[min(960px,calc(100vw-24px))] overflow-hidden"
        id="video-lightbox"
        label="Video prewedding"
        closeLabel="Tutup video"
        onKeyDown={(e) => arrows(e, videoToPhoto)}
        onClose={() => {
          setVideoSrc("");
          if (resumeMusic.current) soundtrack.resume();
          resumeMusic.current = false;
        }}
      >
        <div className="relative aspect-video w-full bg-black [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:size-full [&_iframe]:border-0">
          <EmbedFrame
            id="gallery-video-frame"
            title="Video Prewedding Pipit dan Alwi"
            src={videoSrc}
          />
        </div>
        <button className={cn(navButton, "left-3")} id="video-prev" aria-label="Foto sebelumnya" hidden={!n} onClick={() => videoToPhoto(-1)}>
          {"‹"}
        </button>
        <button className={cn(navButton, "right-3")} id="video-next" aria-label="Foto berikutnya" hidden={!n} onClick={() => videoToPhoto(1)}>
          {"›"}
        </button>
        <div className={caption} id="video-count">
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

const liveButton = "text-[9px] tracking-[1px]";

// YouTube Live tampil sebagai pratinjau video; tautan lain tetap berupa tombol.
export function Live() {
  const { config } = useInvitation();
  const [reveal, ref] = useReveal();
  const url = safeUrl(config.liveUrl);
  const id = youtubeVideoId(url);
  // Alamat sematan memakai origin halaman, jadi baru disusun di browser.
  const hydrated = useHydrated();
  const src = hydrated && id ? youtubeEmbed(id) : "";
  return (
    <section className="section flex min-h-[600px] flex-col justify-center bg-none px-(--card-gutter) py-[45px]" id="live">
      <div
        className={cn(
          reveal,
          "rounded-[6px_30px] border border-solid border-(--modern-border) border-l-[3px] border-l-[#ac9b63] bg-(--modern-card) px-(--card-padding) py-[26px] [&_p]:font-body [&_p]:text-[12px] [&_p]:leading-[1.8]",
        )}
        ref={ref}
      >
        <h2 className="m-0 mb-5 font-heading text-[33px] tracking-[-.7px] normal-case">{"Live Streaming"}</h2>
        <p>{"Dan ikuti prosesi pernikahan kami melalui tautan berikut."}</p>
        {id && (
          <div
            className="relative mx-0 mt-[18px] mb-0 aspect-video w-full overflow-hidden rounded-[14px] bg-[#1f2a1f] shadow-[0_10px_28px_#304c3526] [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:size-full [&_iframe]:border-0"
            id="live-video"
          >
            <EmbedFrame id="live-frame" title="Live Streaming Pernikahan" loading="lazy" src={src} />
          </div>
        )}
        {url && !id && (
          <a className={button("solid", liveButton)} id="live-link" href={url} target="_blank" rel="noopener noreferrer">
            {"◎ LIVE INSTAGRAM"}
          </a>
        )}
        {!url && <p className="font-body text-[12px] leading-[1.6]">{"Tautan siaran langsung akan ditambahkan."}</p>}
      </div>
      {id && (
        <a
          className={button("solid", cn(liveButton, "mx-auto mt-[18px] mb-0 flex w-fit [&_svg]:size-4"))}
          id="live-youtube"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon name="play" hidden />
          {"Tonton di YouTube"}
        </a>
      )}
    </section>
  );
}
