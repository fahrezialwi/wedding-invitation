"use client";

import { useInvitation } from "@/components/invitation/context";
import { Icon } from "@/components/invitation/icons";
import { Photo } from "@/components/invitation/photo";
import { useReveal } from "@/components/invitation/reveal";
import { button, cardSurface } from "@/components/invitation/ui";
import { cn } from "@/lib/cn";
import { instagramLink } from "@/lib/invitation/links";

type Person = { full: string; nick: string; child: string; parents: string; photo: string; instagram: string; id: string };

function Profile({ person }: { person: Person }) {
  const { active } = useInvitation();
  const [reveal, ref] = useReveal();
  const ig = instagramLink(person.instagram);
  const name = "mx-3 font-heading text-[clamp(22px,6.6vw,30px)] leading-[1.2] font-normal tracking-[-1.2px] whitespace-nowrap text-inherit [font-synthesis:none]";
  return (
    <article className={cn(reveal, "relative z-[1] m-0 px-(--card-gutter) pt-[18px] pb-0")} ref={ref}>
      <div className={cn(cardSurface, "relative m-0 w-full max-w-none overflow-visible rounded-[6px_35px] px-(--card-padding) pt-[15px] pb-7 text-center")}>
        <div className="relative m-0 h-[340px] w-full overflow-hidden rounded-[6px_28px] p-0 max-[450px]:h-[330px]">
          <div className="relative block size-full place-content-center overflow-hidden rounded-[6px_28px] bg-[#ddd]" id={`portrait-${person.id}`}>
            {/* lazy + prioritas rendah: foto mempelai baru diunduh saat mendekati layar. */}
            <Photo
              sample
              loading="lazy"
              fetchPriority="low"
              src={person.photo}
              alt={`Foto ${person.nick}`}
              className="absolute inset-0 size-full rounded-[inherit] object-cover object-[center_20%]"
            />
          </div>
        </div>
        <h3 className={cn(name, "mt-[22px] mb-0.5")}>{person.full}</h3>
        <p className={cn(name, "mt-0 mb-3")}>
          {"("}
          <span>{person.nick}</span>
          {")"}
        </p>
        <p className="mx-3 mt-0 mb-[17px] font-body text-[12px] leading-[1.8] text-[#6a7863]">
          {person.child}
          <br />
          <span className="block">{person.parents}</span>
        </p>
        {ig.url && (
          <a
            className={button("solid", "ml-0 min-h-[28px] border-0 px-3.5 py-2 text-[8px] font-medium tracking-[.8px]")}
            id={`${person.id}-instagram`}
            href={ig.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="instagram" hidden />
            <span>{`@${ig.handle}`}</span>
          </a>
        )}
        {/* Buket bunga di tepi kartu; gambarnya baru dimuat setelah undangan dibuka. */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-[235px] -right-[22px] z-[4] h-[135px] w-[70px] rotate-12 bg-contain bg-center bg-no-repeat opacity-[.92]",
            active ? "bg-(image:--bouquet)" : "bg-none",
          )}
        ></div>
      </div>
    </article>
  );
}

export function Couple() {
  const { config: c, guest } = useInvitation();
  const [introReveal, introRef] = useReveal();
  const [andReveal, andRef] = useReveal();
  const bride: Person = {
    id: "bride",
    full: c.brideFull,
    nick: c.bride,
    child: "Putri pertama dari",
    parents: c.brideParents,
    photo: c.bridePhoto,
    instagram: c.brideInstagram,
  };
  const groom: Person = {
    id: "groom",
    full: c.groomFull,
    nick: c.groom,
    child: "Putra pertama dari",
    parents: guest.nasution && c.groomParentsNasution ? c.groomParentsNasution : c.groomParents,
    photo: c.groomPhoto,
    instagram: c.groomInstagram,
  };
  return (
    <section className="section bg-none px-0 pt-[45px] pb-10" id="mempelai">
      <div
        id="salam"
        ref={introRef}
        className={cn(
          introReveal,
          cardSurface,
          "mx-(--card-gutter) mt-0 mb-[22px] w-[calc(100%-2*var(--card-gutter))] rounded-[6px_34px] px-(--card-padding) py-8 text-center",
        )}
      >
        <h2 lang="ar" dir="rtl" className="m-0 mb-6 text-center text-[24px] leading-[1.4] font-normal tracking-normal [font-family:var(--font-arabic),serif]">
          {"بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ"}
        </h2>
        <p className="m-0 text-center font-body text-[12px] leading-[1.8] text-[#61735d]">
          <strong>{"Assalamu'alaikum Warahmatullahi Wabarakatuh"}</strong>
          <br />
          <br />
          {"Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan kami."}
          <br />
          <br />
          {
            "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu."
          }
        </p>
      </div>
      <Profile person={bride} />
      <div className={cn(andReveal, "relative z-[1] mx-auto mt-[22px] mb-0 h-[110px] w-[130px]")} aria-hidden="true" ref={andRef}>
        <span className="m-0 block font-heading text-[95px] leading-[1.1] font-normal text-(--modern-card) opacity-100 [-webkit-text-stroke:3px_#d9d1b9] [paint-order:stroke_fill]">
          {"&"}
        </span>
      </div>
      <Profile person={groom} />
    </section>
  );
}
