"use client";

import { type ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/invitation/icons";
import { button } from "@/components/invitation/ui";
import { cn } from "@/lib/cn";
import { youtubeVideoId } from "@/lib/invitation/links";

// Musik latar: lagu YouTube (pemutar tersembunyi) atau MP3 pilihan tamu bila YouTube gagal.

type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
  unMute(): void;
  setVolume(v: number): void;
  getVolume(): number;
  isMuted(): boolean;
  getIframe(): HTMLIFrameElement;
  destroy(): void;
};
type YTEvent = { target: YTPlayer; data: number };
type YTNamespace = { Player: new (el: HTMLElement, options: object) => YTPlayer };
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export type Soundtrack = {
  playing: boolean;
  help: { open: boolean; text: string };
  audioRef: RefObject<HTMLAudioElement | null>;
  hostRef: RefObject<HTMLDivElement | null>;
  toggle(): void;
  retry(): void;
  dismissHelp(): void;
  chooseFile(file: File): void;
  // Dipanggil saat undangan dibuka: mulai lagu.
  start(): void;
  // Jeda musik (mis. saat video diputar); hasilnya true bila tadi sedang berputar.
  pause(): boolean;
  resume(): void;
};

const setMusicState = (state: string) => (document.body.dataset.musicState = state);

export function useSoundtrack(youtubeUrl: string, initialMp3: string, opened: boolean, enabled: boolean): Soundtrack {
  const audioRef = useRef<HTMLAudioElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [help, setHelp] = useState({ open: false, text: "Tekan Aktifkan musik untuk memulai suara." });
  const openedRef = useRef(opened);
  useEffect(() => {
    openedRef.current = opened;
  }, [opened]);

  const api = useMemo(() => {
    const videoId = youtubeVideoId(youtubeUrl);
    const yt = {
      player: null as YTPlayer | null,
      ready: false,
      playing: false,
      pending: false,
      loading: false,
      loadTimer: 0,
      playTimer: 0,
      // MP3 yang dipakai (bawaan atau pilihan tamu); kosong = YouTube.
      mp3: initialMp3,
    };
    const audio = () => audioRef.current!;

    const showHelp = (text: string, show = true) => setHelp({ text, open: show && openedRef.current });
    const sync = () => {
      const a = audio();
      const now = yt.mp3 ? !a.paused && !a.muted : yt.playing;
      setPlaying(now);
      if (now) {
        setHelp((h) => ({ ...h, open: false }));
        setMusicState("playing");
      }
    };

    const startYouTube = () => {
      if (!yt.ready || !yt.player) return;
      clearTimeout(yt.playTimer);
      yt.pending = false;
      setMusicState("starting");
      yt.player.unMute();
      yt.player.setVolume(70);
      yt.player.playVideo();
      yt.playTimer = window.setTimeout(() => {
        if (yt.playing) return;
        setMusicState("needs-tap");
        showHelp("Musik belum aktif. Tekan tombol di bawah untuk memulai suara.");
      }, 4500);
    };

    const createPlayer = () => {
      const host = hostRef.current;
      if (yt.player || !videoId || yt.mp3 || !window.YT?.Player || !host) return;
      const el = document.createElement("div");
      el.id = "youtube-player";
      host.replaceChildren(el);
      yt.player = new window.YT.Player(el, {
        width: "100%",
        height: "200",
        videoId,
        playerVars: { playsinline: 1, controls: 1, rel: 0, loop: 1, playlist: videoId, autoplay: 0, origin: location.origin },
        events: {
          onReady(e: YTEvent) {
            clearTimeout(yt.loadTimer);
            yt.ready = true;
            yt.loading = false;
            e.target.setVolume(70);
            const iframe = e.target.getIframe();
            iframe.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
            iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
            setMusicState("ready");
            if (yt.pending) startYouTube();
            sync();
          },
          onStateChange(e: YTEvent) {
            if (e.data === 1 || e.data === 2) clearTimeout(yt.playTimer);
            yt.playing = e.data === 1;
            if (yt.playing) {
              if (e.target.isMuted() || e.target.getVolume() === 0) {
                yt.playing = false;
                setMusicState("muted");
                showHelp("Pemutar masih dalam kondisi bisu. Tekan Aktifkan musik.");
              } else setMusicState("playing");
            } else if (e.data === 2) setMusicState("paused");
            else if (e.data === 3) setMusicState("buffering");
            sync();
          },
          onAutoplayBlocked() {
            clearTimeout(yt.playTimer);
            yt.pending = false;
            yt.playing = false;
            setMusicState("needs-tap");
            showHelp("Browser menahan pemutaran otomatis. Tekan Aktifkan musik.");
            sync();
          },
          onError() {
            clearTimeout(yt.loadTimer);
            clearTimeout(yt.playTimer);
            yt.playing = false;
            yt.loading = false;
            setMusicState("error");
            showHelp("YouTube belum dapat memutar lagu ini. Coba tombol putar pada pemutar, atau pilih MP3.");
            sync();
          },
        },
      });
    };

    // Muat API YouTube sekali; play=true berarti langsung putar begitu siap.
    const prepare = (play = false) => {
      if (yt.mp3 || !videoId) return;
      yt.pending = yt.pending || play;
      if (yt.ready && yt.player) {
        if (play) startYouTube();
        return;
      }
      if (window.YT?.Player) return createPlayer();
      if (yt.loading) return;
      yt.loading = true;
      setMusicState("loading");
      window.onYouTubeIframeAPIReady = createPlayer;
      if (!document.getElementById("youtube-api")) {
        const script = document.createElement("script");
        script.id = "youtube-api";
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        script.onerror = () => {
          clearTimeout(yt.loadTimer);
          script.remove();
          yt.loading = false;
          setMusicState("error");
          showHelp("Pemutar belum terhubung. Coba lagi atau pilih MP3.");
        };
        document.head.append(script);
      }
      clearTimeout(yt.loadTimer);
      yt.loadTimer = window.setTimeout(() => {
        if (yt.ready) return;
        yt.loading = false;
        setMusicState("needs-tap");
        showHelp("Lagu belum berhasil dimuat. Tekan Aktifkan musik atau pilih MP3.");
      }, 12000);
    };

    const playMp3 = () => {
      const a = audio();
      a.muted = false;
      a.volume = 0.7;
      a.play()
        .then(() => {
          setMusicState("playing");
          showHelp("", false);
          sync();
        })
        .catch(() => {
          setMusicState("needs-tap");
          showHelp("MP3 siap. Tekan Aktifkan musik untuk memulai suara.");
        });
    };

    const pause = () => {
      const a = audio();
      const was = yt.mp3 ? !a.paused && !a.muted : yt.playing;
      if (!a.paused) a.pause();
      if (yt.ready && yt.player && yt.playing) yt.player.pauseVideo();
      return was;
    };

    return {
      videoId,
      sync,
      prepare,
      pause,
      start() {
        sync();
        if (yt.mp3) playMp3();
        else prepare(true);
      },
      toggle() {
        const a = audio();
        if (yt.mp3) {
          if (a.paused || a.muted) playMp3();
          else {
            a.pause();
            setMusicState("paused");
          }
          return;
        }
        if (!videoId) return showHelp("Tautan musik belum diisi. Anda dapat memilih MP3.");
        if (yt.ready && yt.player && yt.playing) yt.player.pauseVideo();
        else prepare(true);
      },
      retry() {
        if (yt.mp3) playMp3();
        else prepare(true);
      },
      resume() {
        if (yt.mp3) playMp3();
        else if (yt.ready && yt.player) yt.player.playVideo();
      },
      chooseFile(file: File) {
        try {
          if (file.size > 12 * 1024 * 1024) throw new Error("Pilih MP3 berukuran maksimal 12 MB.");
          if (!file.name.toLowerCase().endsWith(".mp3") && !["audio/mpeg", "audio/mp3"].includes(file.type))
            throw new Error("Gunakan berkas MP3.");
          if (yt.ready && yt.player) yt.player.pauseVideo();
          yt.mp3 = URL.createObjectURL(file);
          audio().src = yt.mp3;
          playMp3();
        } catch (err) {
          showHelp((err as Error).message);
        }
      },
      dispose() {
        clearTimeout(yt.loadTimer);
        clearTimeout(yt.playTimer);
        audioRef.current?.pause();
        try {
          yt.player?.destroy();
        } catch {}
        Object.assign(yt, { player: null, ready: false, playing: false, pending: false, loading: false });
        if (window.onYouTubeIframeAPIReady === createPlayer) delete window.onYouTubeIframeAPIReady;
      },
    };
  }, [youtubeUrl, initialMp3]);

  // Pemutar disiapkan sejak awal agar lagu bisa langsung mulai saat undangan dibuka.
  useEffect(() => {
    if (enabled) api.prepare(false);
    const a = audioRef.current!;
    const onHide = () => {
      if (document.hidden) api.pause();
    };
    a.addEventListener("play", api.sync);
    a.addEventListener("pause", api.sync);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      a.removeEventListener("play", api.sync);
      a.removeEventListener("pause", api.sync);
      document.removeEventListener("visibilitychange", onHide);
      api.dispose();
    };
  }, [api, enabled]);

  return {
    playing,
    help,
    audioRef,
    hostRef,
    toggle: api.toggle,
    retry: api.retry,
    dismissHelp: () => setHelp((h) => ({ ...h, open: false })),
    chooseFile: api.chooseFile,
    start: api.start,
    pause: api.pause,
    resume: api.resume,
  };
}

// Tombol melayang (musik & RSVP): kotak 39px di bawah, sejajar tepi kolom undangan.
export const floatingButton =
  "fixed bottom-[18px] min-w-0 size-[39px] items-center justify-center gap-2 rounded-[12px] border border-solid p-0 font-body text-[10px] font-medium shadow-[0_6px_25px_#304c3520] [&_svg]:size-4";
const helpFont = "font-[family-name:'DM_Sans',Arial,sans-serif]";

// Tombol musik melayang, panel bantuan saat browser menahan suara, dan pemutar tersembunyi.
// children tampil tepat setelah tombol musik (tombol melayang lain).
export function SoundtrackControls({
  soundtrack,
  opened,
  initialMp3,
  children,
}: {
  soundtrack: Soundtrack;
  opened: boolean;
  initialMp3: string;
  children?: ReactNode;
}) {
  const { playing, help, toggle, retry, dismissHelp, chooseFile, audioRef, hostRef } = soundtrack;
  const fileRef = useRef<HTMLInputElement>(null);
  const label = playing ? "Jeda musik" : "Putar musik";
  return (
    <>
      <div hidden aria-hidden="true">
        <div id="youtube-container" ref={hostRef} />
      </div>
      <button
        className={cn(
          floatingButton,
          "right-auto left-[max(15px,calc((100vw-450px)/2+15px))] z-[35] flex place-items-center backdrop-blur-[10px] min-[900px]:left-[calc(100vw-var(--col-w)+15px)] in-[.preview-mode]:hidden!",
          // Saat musik diputar (aria-pressed) tombolnya hijau penuh.
          "border-[#dae4d2] bg-[#fcfef8ed] text-[#304c35] aria-pressed:border-[#304c35] aria-pressed:bg-[#304c35] aria-pressed:text-white",
        )}
        id="sound-button"
        hidden={!opened}
        aria-label={label}
        aria-pressed={playing}
        title={label}
        onClick={toggle}
      >
        {/* Ikon = aksi saat diketuk: not untuk memutar, not dicoret untuk mematikan. */}
        <Icon name={playing ? "music-off" : "music"} hidden />
      </button>
      {children}
      {/* Satu-satunya <audio>: dipakai bila tamu memilih MP3 sendiri. */}
      <audio id="music" loop preload="none" ref={audioRef} src={initialMp3 || undefined}></audio>
      <div
        id="music-help"
        className={cn(
          helpFont,
          "fixed right-[max(18px,calc((100vw-450px)/2+18px))] bottom-[72px] z-[120] w-[min(330px,calc(100vw-36px))] rounded-[6px_26px] border border-solid border-[#d9d1b9] bg-[#fffdf5f5] p-[22px] text-[#4a533c] shadow-[0_15px_50px_#3b43222b] backdrop-blur-[12px] min-[900px]:right-[18px]",
        )}
        hidden={!help.open}
        role="status"
      >
        <button
          type="button"
          id="music-dismiss"
          className="absolute top-2 right-[11px] border-0 bg-transparent px-1.5 py-0.5 text-[22px] text-[#738167]"
          aria-label="Tutup bantuan musik"
          onClick={dismissHelp}
        >
          {"×"}
        </button>
        <strong className="font-[family-name:'DM_Serif_Display',Georgia,serif] text-[23px] font-normal">{"Musik undangan"}</strong>
        <p id="music-help-text" className="mx-0 mt-3 mb-[17px] text-[12px] leading-[1.7]">
          {help.text}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" id="music-retry" className={button("solid", cn("px-3.5", helpFont))} onClick={retry}>
            {"Aktifkan musik"}
          </button>
          <button type="button" id="music-choose" className={button("outline", cn("px-3.5", helpFont))} onClick={() => fileRef.current?.click()}>
            {"Pilih MP3"}
          </button>
        </div>
      </div>
      <input
        type="file"
        id="quick-music"
        accept="audio/mpeg,audio/mp3"
        hidden
        aria-label="Pilih musik MP3"
        ref={fileRef}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) chooseFile(file);
        }}
      />
    </>
  );
}
