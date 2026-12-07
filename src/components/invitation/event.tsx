"use client";

import { useEffect, useState } from "react";
import { useInvitation } from "@/components/invitation/context";
import { Icon } from "@/components/invitation/icons";
import { useReveal } from "@/components/invitation/reveal";
import { downloadCalendar } from "@/lib/invitation/calendar";
import { eventLabel, fullDate, weddingDate } from "@/lib/invitation/config";
import { safeUrl } from "@/lib/invitation/links";

export function MapLink({ className = "btn map-link", ...rest }: { className?: string; id?: string; "data-track"?: string }) {
  const { config } = useInvitation();
  const url = safeUrl(config.mapUrl);
  if (!url) return null;
  return (
    <a className={className} href={url} target="_blank" rel="noopener noreferrer" {...rest}>
      <Icon name="pin" hidden />
      {"Lihat Lokasi"}
    </a>
  );
}

export function useSaveCalendar() {
  const { config, toast } = useInvitation();
  return () => {
    downloadCalendar(config);
    toast("Kalender diunduh. Buka berkas untuk menyimpan acaranya.");
  };
}

export function WeddingEvent() {
  const { config: c } = useInvitation();
  const [headReveal, headRef] = useReveal();
  const [cardReveal, cardRef] = useReveal();
  return (
    <section className="section event" id="acara">
      <div className={`${headReveal} event-heading`} ref={headRef}>
        <h2 className="split-heading">
          <span>{"Wedding"}</span>
          <em>{"Event"}</em>
        </h2>
        <p className="lead">
          {
            "Tanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami:"
          }
        </p>
      </div>
      <article className={`event-card ${cardReveal}`} ref={cardRef}>
        <h3 className="script">{"Akad & Resepsi"}</h3>
        <p className="event-day">{fullDate(c)}</p>
        <p className="event-time">{eventLabel(c)}</p>
        <div className="event-location">
          <div className="event-location-text">
            <p className="event-venue">{c.venue}</p>
            <p className="event-address">{c.address}</p>
            <MapLink />
          </div>
        </div>
      </article>
    </section>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

// Hitung mundur menuju akad; diperbarui tiap detik (dimulai setelah halaman aktif di browser).
function useCountdown(target: Date) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, target.getTime() - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);
  const total = Math.floor((left ?? 0) / 1000);
  return {
    done: left === 0,
    parts: [
      [Math.floor(total / 86400), "Day", "cd-days"],
      [Math.floor(total / 3600) % 24, "Hrs", "cd-hours"],
      [Math.floor(total / 60) % 60, "Min", "cd-mins"],
      [total % 60, "Sec", "cd-secs"],
    ] as const,
  };
}

export function SaveTheDate() {
  const { config } = useInvitation();
  const [reveal, ref] = useReveal();
  const [target] = useState(() => weddingDate(config, config.akadStart));
  const { done, parts } = useCountdown(target);
  const save = useSaveCalendar();
  return (
    <section className="section save-date" id="tanggal">
      <div className={`arch ${reveal}`} ref={ref}>
        <h2 className="script">{"Save the Date"}</h2>
        <p className="verse-text">
          {
            "Di antara tanda-tanda (kebesaran)-Nya ialah bahwa Dia menciptakan pasangan-pasangan untukmu dari (jenis) dirimu sendiri agar kamu merasa tenteram kepadanya. Dia menjadikan di antaramu rasa cinta dan kasih sayang. Sesungguhnya pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir."
          }
        </p>
        <p className="verse-source">{"- Ar-Rum Ayat 21 -"}</p>
        <div className="countdown" role="timer" aria-label="Hitung mundur menuju akad">
          {parts.map(([value, label, id]) => (
            <div className="time-unit" key={id}>
              <b id={id}>{pad(value)}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
        {done && <p className="small">{"Hari bahagia telah tiba."}</p>}
        <button className="btn" id="calendar" onClick={save}>
          <Icon name="calendar" />
          {"Save the Date"}
        </button>
      </div>
    </section>
  );
}

const BEHIND_STORY = [
  "Setiap perjalanan memiliki ceritanya sendiri, begitu pula dengan kita. Ada doa yang diam-diam kita panjatkan, harapan yang kita simpan, dan masa depan yang perlahan kita impikan bersama.",
  "Hingga akhirnya, Allah mempertemukan langkah kita pada satu tujuan. Hari ini, dengan penuh syukur, kita memutuskan untuk melangkah lebih jauh, mengikat dua hati dalam satu janji.",
  "Semoga perjalanan ini menjadi awal dari kisah panjang yang dipenuhi cinta, kesabaran, dan kebahagiaan. Bukan hanya untuk hari ini, tetapi untuk selamanya.",
];

export function BehindStory() {
  const [reveal, ref] = useReveal();
  return (
    <section className="section save-date behind-story" id="behind-story">
      <div className={`arch ${reveal}`} ref={ref}>
        <h2 className="script">{"Our Story"}</h2>
        {BEHIND_STORY.map((text) => (
          <p className="verse-text" key={text}>
            {text}
          </p>
        ))}
      </div>
    </section>
  );
}
