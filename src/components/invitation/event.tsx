"use client";

import { useEffect, useState } from "react";
import { useInvitation } from "@/components/invitation/context";
import { Icon } from "@/components/invitation/icons";
import { useReveal } from "@/components/invitation/reveal";
import { SplitHeading } from "@/components/invitation/split-heading";
import { button, cardSurface, lead } from "@/components/invitation/ui";
import { cn } from "@/lib/cn";
import { downloadCalendar } from "@/lib/invitation/calendar";
import { eventLabel, fullDate, weddingDate } from "@/lib/invitation/config";
import { safeUrl } from "@/lib/invitation/links";

export function MapLink({ className, ...rest }: { className: string; id?: string; "data-track"?: string }) {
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
  const body = "font-body text-[12px] leading-[1.8] text-[#708168]";
  return (
    <section
      id="acara"
      className="section min-h-[710px] bg-(image:--cover) bg-[position:center_bottom] bg-cover bg-no-repeat px-(--card-gutter) pt-[42px] pb-[290px] text-[#304c35] max-[450px]:pb-[270px]"
    >
      <div
        ref={headRef}
        className={cn(
          headReveal,
          "mb-[18px] rounded-[5px_30px] border border-solid border-(--modern-border) border-l-[3px] border-l-[#ac9b63] bg-(--modern-card) px-(--card-padding) py-6 text-center",
        )}
      >
        <SplitHeading first="Wedding" second="Event" className="text-[41px]" />
        <p className={cn(lead, "m-0 text-[11px] leading-[1.8]")}>
          {
            "Tanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami:"
          }
        </p>
      </div>
      <article
        ref={cardRef}
        className={cn(
          cardReveal,
          cardSurface,
          "relative mx-0 mt-[18px] mb-[22px] w-full max-w-none rounded-[6px_35px] px-(--card-padding) py-[30px] text-center text-[#304c35] outline-offset-[7px] max-[450px]:px-[23px]",
        )}
      >
        <h3 className="m-0 mb-[18px] font-heading text-[36px] leading-[1.2] font-normal tracking-[-1px]">{"Akad & Resepsi"}</h3>
        <p className="mb-0 font-body text-[14px] leading-[1.5] font-semibold tracking-normal normal-case">{fullDate(c)}</p>
        <p className={cn(body, "mx-0 mt-2.5 mb-[23px] block rounded-none bg-none p-0 font-normal tracking-normal")}>{eventLabel(c)}</p>
        <div className="mb-[22px] text-center">
          <div>
            <p className="m-0 mb-2 font-body text-[14px] leading-[1.5] font-semibold">{c.venue}</p>
            <p className={cn(body, "m-0")}>{c.address}</p>
            <MapLink className={button("solid", "mt-[22px] [&_svg]:size-4")} />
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

// Kartu ayat (Save the Date & Our Story): krem, garis emas di kiri.
const arch = cn(
  "relative z-[1] rounded-[6px_35px] border border-solid border-[#c7b88b77] border-l-[3px] border-l-[#ac9b63] bg-(--modern-card)",
  "px-(--card-padding) py-7 shadow-[0_14px_35px_#304c350d] max-[450px]:py-[27px]",
);
const archTitle = "m-0 mb-[22px] text-center font-heading text-[37px] leading-[1.2] font-medium tracking-[-1px] normal-case";
const verse = "text-center font-body text-[12px] leading-[1.8] text-[#67785f]";
// Section berlatar ilustrasi; Save the Date tanpa latar.
const archSection = "section px-(--card-gutter) pt-[60px]";

export function SaveTheDate() {
  const { config } = useInvitation();
  const [reveal, ref] = useReveal();
  const [target] = useState(() => weddingDate(config, config.akadStart));
  const { done, parts } = useCountdown(target);
  const save = useSaveCalendar();
  return (
    <section className={cn(archSection, "min-h-0 bg-none pb-[42px]")} id="tanggal">
      <div className={cn(reveal, arch)} ref={ref}>
        <h2 className={archTitle}>{"Save the Date"}</h2>
        <p className={cn(verse, "mx-auto mt-0 mb-2.5")}>
          {
            "Di antara tanda-tanda (kebesaran)-Nya ialah bahwa Dia menciptakan pasangan-pasangan untukmu dari (jenis) dirimu sendiri agar kamu merasa tenteram kepadanya. Dia menjadikan di antaramu rasa cinta dan kasih sayang. Sesungguhnya pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir."
          }
        </p>
        <p className="m-0 mt-[13px] mb-7 text-center font-body text-[12px] tracking-[.5px]">{"- Ar-Rum Ayat 21 -"}</p>
        <div className="mx-0 my-[23px] flex justify-center gap-2" role="timer" aria-label="Hitung mundur menuju akad">
          {parts.map(([value, label, id]) => (
            <div key={id} className="relative w-[54px] rounded-[7px] border border-solid border-[#d9d6b866] bg-[#eeeede] px-[3px] pt-[11px] pb-2 font-body">
              <b id={id} className="block font-heading text-[31px] leading-[1.15] font-normal tracking-[-1px] tabular-nums">
                {pad(value)}
              </b>
              <span className="font-body text-[8px] leading-[1.5] tracking-normal normal-case">{label}</span>
            </div>
          ))}
        </div>
        {done && <p className="font-body text-[12px] leading-[1.6]">{"Hari bahagia telah tiba."}</p>}
        <button className={button("solid", "px-4 py-2 tracking-[1px]")} id="calendar" onClick={save}>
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
    <section
      id="behind-story"
      className={cn(archSection, "min-h-0 bg-(image:--cover) bg-bottom bg-cover pb-[60px]")}
    >
      <div className={cn(reveal, arch)} ref={ref}>
        <h2 className={archTitle}>{"Our Story"}</h2>
        {BEHIND_STORY.map((text) => (
          <p className={cn(verse, "mx-auto mt-0 mb-3.5")} key={text}>
            {text}
          </p>
        ))}
      </div>
    </section>
  );
}
