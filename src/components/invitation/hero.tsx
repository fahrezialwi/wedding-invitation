"use client";

import { useEffect, useRef, useState } from "react";
import { useInvitation } from "@/components/invitation/context";
import { Icon } from "@/components/invitation/icons";
import { Photo } from "@/components/invitation/photo";
import { cn } from "@/lib/cn";
import { couple } from "@/lib/invitation/config";
import { useClientValue } from "@/lib/use-client-value";

export function PhotoWall() {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "fixed top-0 left-1/2 z-[-1] h-screen w-[min(450px,100%)] -translate-x-1/2 overflow-hidden bg-[#e5ebda]",
        "min-[900px]:right-0 min-[900px]:left-auto min-[900px]:w-(--col-w) min-[900px]:translate-x-0",
        "after:absolute after:inset-0 after:bg-[linear-gradient(#f5f1de33,#f5f1de77,#f5f1de44)] after:content-['']",
      )}
    >
      {/* Tertutup sampul saat halaman dibuka: prioritas rendah agar tidak berebut sinyal dengan foto sampul. */}
      <img
        src="/assets/4a327d2abb6e2d86.webp"
        alt=""
        loading="lazy"
        fetchPriority="low"
        className="size-full object-cover object-bottom opacity-[.68]"
      />
    </div>
  );
}

// Pembuka: video ±20 detik diputar saat undangan dibuka; judul & foto masuk setelahnya.
export function Hero({ coverGone }: { coverGone: boolean }) {
  const { config, opened, preview } = useInvitation();
  const video = useRef<HTMLVideoElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [played, setPlayed] = useState(false);
  const [ended, setEnded] = useState(false);
  const finish = () => {
    setPlayed(true);
    setEnded(true);
  };
  // Video dilewati di pratinjau bagian lain dan bila perangkat meminta gerakan dikurangi.
  const reducedMotion = useClientValue(() => matchMedia("(prefers-reduced-motion: reduce)").matches, false);
  const skipped = (!!preview && preview !== "cover") || (opened && reducedMotion);
  const complete = played || skipped;
  const videoHidden = ended || skipped;

  useEffect(() => {
    const v = video.current;
    if (skipped) v?.pause();
    if (!opened || !v || skipped) return;
    v.currentTime = 0;
    v.play().catch(finish);
    const timer = setTimeout(() => setPlayed(true), 10300);
    return () => {
      clearTimeout(timer);
      v.pause();
    };
  }, [opened, skipped]);

  // Setelah sampul hilang, fokus pindah ke judul pembuka (pembaca layar mulai dari sini).
  useEffect(() => {
    if (opened && coverGone) heading.current?.focus({ preventScroll: true });
  }, [opened, coverGone]);

  return (
    <section
      id="home"
      aria-label="Pembuka"
      className="section block h-svh min-h-[720px] bg-(image:--frame) bg-cover bg-center p-0"
    >
      <video
        id="opening-video"
        ref={video}
        muted
        playsInline
        preload="none"
        poster="/assets/8465d0462a709e4f.webp"
        hidden={videoHidden}
        onEnded={finish}
        onError={finish}
        className="absolute inset-0 z-0 size-full object-cover motion-reduce:hidden"
      >
        <source src="/assets/opening-olive-clean.mp4" type="video/mp4" />
      </video>
      {/* Judul & foto muncul perlahan setelah video pembuka selesai. */}
      <div
        className={cn(
          "relative z-[1] flex size-full flex-col items-center justify-start p-0 pt-[12svh] [transition:opacity_1.4s]",
          "[@media(max-height:650px)]:pt-[55px]",
          complete ? "opacity-100" : "opacity-0 motion-reduce:opacity-100",
        )}
      >
        <div className="relative top-1.5 mb-5 font-body text-[12px] leading-[1.4] font-semibold tracking-[3px] uppercase">
          {"THE WEDDING OF"}
        </div>
        <div className="photo-spinner relative h-[44svh] max-h-[410px] min-h-[280px] w-[64%] overflow-hidden rounded-[130px_130px_8px_8px] border border-solid border-[#a9925d] bg-[#eee] shadow-[9px_12px_0_#c8b88d33]">
          <Photo data-photo="heroPhoto" sample src={config.heroPhoto} alt="Foto Pipit dan Alwi" fetchPriority="low" className="size-full object-cover" />
        </div>
        <h2
          ref={heading}
          tabIndex={-1}
          className="mx-0 mt-7 mb-[9px] font-heading text-[clamp(40px,10vw,44px)] leading-[1.2] font-normal tracking-[-1px] normal-case [font-synthesis:none]"
        >
          {couple(config)}
        </h2>
        <a
          href="#mempelai"
          className="mx-auto mt-2 flex w-fit flex-col items-center gap-1.5 text-center font-body text-[8px] tracking-[1px] uppercase no-underline"
        >
          {"Gulir ke bawah"}
          <Icon name="arrow" className="h-[17px] w-4 animate-[hint_2.5s_ease_infinite]" />
        </a>
      </div>
    </section>
  );
}
