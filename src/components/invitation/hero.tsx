"use client";

import { useEffect, useRef, useState } from "react";
import { useInvitation } from "@/components/invitation/context";
import { Icon } from "@/components/invitation/icons";
import { Photo } from "@/components/invitation/photo";
import { cn } from "@/lib/cn";
import { couple } from "@/lib/invitation/config";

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
  const [complete, setComplete] = useState(false);
  const [videoHidden, setVideoHidden] = useState(false);
  const finish = () => {
    setComplete(true);
    setVideoHidden(true);
  };

  useEffect(() => {
    if (preview && preview !== "cover") {
      video.current?.pause();
      finish();
    }
  }, [preview]);

  useEffect(() => {
    const v = video.current;
    if (!opened || !v) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
    v.currentTime = 0;
    v.play().catch(finish);
    const timer = setTimeout(() => setComplete(true), 10300);
    return () => {
      clearTimeout(timer);
      v.pause();
    };
  }, [opened]);

  // Setelah sampul hilang, fokus pindah ke judul pembuka (pembaca layar mulai dari sini).
  useEffect(() => {
    if (opened && coverGone) heading.current?.focus({ preventScroll: true });
  }, [opened, coverGone]);

  return (
    <section className={complete ? "section hero motion-complete" : "section hero"} id="home" aria-label="Pembuka">
      <video
        className="opening-video"
        id="opening-video"
        ref={video}
        muted
        playsInline
        preload="none"
        poster="/assets/8465d0462a709e4f.webp"
        hidden={videoHidden}
        onEnded={finish}
        onError={finish}
      >
        <source src="/assets/opening-olive-clean.mp4" type="video/mp4" />
      </video>
      <div className="hero-copy">
        <div className="eyebrow hero-eyebrow">{"THE WEDDING OF"}</div>
        <div className="hero-photo">
          <Photo data-photo="heroPhoto" sample src={config.heroPhoto} alt="Foto Pipit dan Alwi" fetchPriority="low" />
        </div>
        <h2 ref={heading} tabIndex={-1}>
          {couple(config)}
        </h2>
        <a className="scroll-hint" href="#mempelai">
          {"Gulir ke bawah"}
          <Icon name="arrow" />
        </a>
      </div>
    </section>
  );
}
