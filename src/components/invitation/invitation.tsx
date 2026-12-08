"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { InvitationProvider, PREVIEW_MODES, type PreviewMode } from "@/components/invitation/context";
import { Cover, DesktopHero } from "@/components/invitation/cover";
import { Couple } from "@/components/invitation/couple";
import { BehindStory, SaveTheDate, WeddingEvent } from "@/components/invitation/event";
import { Gallery, Live, useGalleryViewer } from "@/components/invitation/gallery";
import { Closing, Gift } from "@/components/invitation/gift";
import { Hero, PhotoWall } from "@/components/invitation/hero";
import { Icon, IconSprite } from "@/components/invitation/icons";
import { Rsvp } from "@/components/invitation/rsvp";
import { floatingButton, SoundtrackControls, useSoundtrack } from "@/components/invitation/soundtrack";
import { cn } from "@/lib/cn";
import { config, couple, DEFAULT_GUEST, fullDate, guestFromUrl } from "@/lib/invitation/config";
import { setupTracking } from "@/lib/invitation/tracking";
import { isRsvpOpen } from "@/lib/rsvp-deadline";
import { useClientValue } from "@/lib/use-client-value";

// Lama animasi sampul terbuka sebelum sampul dilepas dari halaman.
const COVER_EXIT_MS = 1600;

function useToast() {
  const [toast, setToast] = useState({ text: "", show: false });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = useCallback((text: string) => {
    setToast({ text, show: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), 4000);
  }, []);
  return [toast, show] as const;
}

// Saat video YouTube di Galeri/Live diputar, musik latar dijeda; progres video dilaporkan
// ke pelacak (25/50/75/100%).
function useEmbedWatcher(pauseMusic: () => void) {
  const frames = useRef(new Set<HTMLIFrameElement>());
  const pause = useRef(pauseMusic);
  useEffect(() => {
    pause.current = pauseMusic;
  });
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
      const frame = [...frames.current].find((f) => f.contentWindow === e.source);
      if (!frame) return;
      let d;
      try {
        d = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      const state = d?.event === "onStateChange" ? d.info : d?.event === "infoDelivery" ? d.info?.playerState : undefined;
      if (state === 1) pause.current();
      if (d?.event === "infoDelivery" || d?.event === "onStateChange")
        window.dispatchEvent(
          new CustomEvent("wedding:video", {
            detail: { frame: frame.id, state, currentTime: d.info?.currentTime, duration: d.info?.duration },
          }),
        );
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return useCallback((frame: HTMLIFrameElement | null) => {
    if (!frame) return;
    frames.current.add(frame);
    return () => {
      frames.current.delete(frame);
    };
  }, []);
}

export default function Invitation() {
  const [opened, setOpened] = useState(false);
  const [coverDone, setCoverDone] = useState(false);
  const [toast, showToast] = useToast();

  // Semua yang bergantung pada link & jam browser dibaca setelah halaman aktif
  // (render server & hidrasi memakai nilai bawaan).
  const search = useClientValue(() => location.search, null);
  const params = useMemo(() => new URLSearchParams(search ?? ""), [search]);
  const guest = useMemo(() => (search === null ? DEFAULT_GUEST : guestFromUrl(params)), [search, params]);
  const mode = params.get("preview") as PreviewMode;
  const preview = mode && PREVIEW_MODES.includes(mode) ? mode : null;
  // Setelah batas RSVP lewat (23.59 WIB), sampul berganti ucapan terima kasih.
  const rsvpClosed = useClientValue(() => !isRsvpOpen(config.rsvpDeadline), false);
  const thanks = rsvpClosed || params.get("sampul") === "terimakasih";
  // Pratinjau selain sampul langsung menampilkan bagiannya, tanpa sampul.
  const coverGone = coverDone || (!!preview && preview !== "cover");

  const active = opened || (!!preview && preview !== "cover");
  const soundtrack = useSoundtrack(config.youtubeUrl, config.music || "", opened, !preview);
  const viewer = useGalleryViewer(config, soundtrack);
  const embedRef = useEmbedWatcher(soundtrack.pause);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("js");
    if (!("IntersectionObserver" in window)) root.classList.add("no-motion");
    document.title = `${couple(config)} · ${config.designVariant} — ${fullDate(config)}`;
    document.querySelector('meta[name="description"]')?.setAttribute("content", `Undangan pernikahan ${couple(config)}, ${fullDate(config)}.`);
    setupTracking(new URLSearchParams(location.search));
    return () => root.classList.remove("js", "no-motion");
  }, []);

  useEffect(() => {
    if (!preview) return;
    const root = document.documentElement;
    root.classList.add("preview-mode", "no-motion");
    if (preview !== "cover") {
      document.body.classList.remove("locked");
      requestAnimationFrame(() => document.getElementById(preview)?.scrollIntoView({ behavior: "instant", block: "start" }));
    }
    return () => root.classList.remove("preview-mode", "no-motion");
  }, [preview]);

  useEffect(() => {
    if (!opened) return;
    const timer = setTimeout(() => setCoverDone(true), COVER_EXIT_MS);
    return () => clearTimeout(timer);
  }, [opened]);

  const open = () => {
    setOpened(true);
    document.body.classList.remove("locked");
    window.scrollTo(0, 0);
    if (!preview) soundtrack.start();
  };

  // Tombol melayang "Konfirmasi Kehadiran": tampil setelah sampul dibuka (bukan di pratinjau).
  const fab = opened && !preview;

  return (
    <InvitationProvider
      value={{
        config,
        guest,
        preview,
        opened,
        active,
        toast: showToast,
        soundtrack,
        openPhoto: viewer.openPhoto,
        openVideo: viewer.openVideo,
        embedRef,
      }}
    >
      <noscript>{"Aktifkan JavaScript untuk membuka undangan."}</noscript>
      <IconSprite />
      <DesktopHero />
      <Cover thanks={thanks} hidden={coverGone} onOpen={open} />
      <main
        className="relative isolate mx-auto min-h-screen w-[min(450px,100%)] overflow-clip bg-transparent [--card-gutter:23px] [--card-padding:23px] min-[900px]:mr-0 min-[900px]:ml-auto min-[900px]:w-(--col-w)"
        id="invitation" inert={!active}>
        <PhotoWall />
        <Hero coverGone={coverGone} />
        <Couple />
        <WeddingEvent />
        <SaveTheDate />
        <Gallery />
        <Live />
        <BehindStory />
        <Gift />
        <Rsvp />
        <Closing />
      </main>
      <SoundtrackControls soundtrack={soundtrack} opened={opened} initialMp3={config.music || ""}>
        <a
          className={cn(
            floatingButton,
            "left-auto right-[max(15px,calc((100vw-450px)/2+15px))] z-[16] inline-flex border-[#304c35] bg-[#304c35] whitespace-nowrap text-white no-underline min-[900px]:right-[18px]",
            fab
              ? "visible pointer-events-auto opacity-100 [transform:none] [transition:opacity_.3s,transform_.3s]"
              : "invisible pointer-events-none opacity-0 [transform:translateY(12px)] [transition:opacity_.3s,transform_.3s,visibility_0s_linear_.3s]",
          )}
          id="rsvp-fab"
          href="#rsvp"
          aria-label="Konfirmasi Kehadiran"
          title="Konfirmasi Kehadiran"
          data-track="Konfirmasi Kehadiran (tombol melayang)"
          aria-hidden={!fab}
          tabIndex={fab ? 0 : -1}
          onClick={(e) => {
            e.preventDefault();
            document.getElementById("rsvp")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        >
          <Icon name="mail" hidden />
        </a>
      </SoundtrackControls>
      <div
        className={cn(
          "pointer-events-none fixed bottom-[30px] left-1/2 z-[150] max-w-[90vw] rounded-[16px] border border-solid border-[#c3b78088] bg-(--forest) px-[22px] py-[13px] text-center font-body text-[11px] text-(--paper) shadow-[0_5px_30px_#0002] [transition:opacity_.25s,transform_.25s] min-[900px]:left-[calc(100vw-var(--col-w)/2)]",
          toast.show ? "opacity-100 [transform:translate(-50%,0)]" : "opacity-0 [transform:translate(-50%,20px)]",
        )}
        id="toast" role="status" aria-live="polite">
        {toast.text}
      </div>
      {viewer.dialogs}
    </InvitationProvider>
  );
}
