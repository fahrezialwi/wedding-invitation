"use client";

import { useInvitation } from "@/components/invitation/context";
import { Icon } from "@/components/invitation/icons";
import { Photo } from "@/components/invitation/photo";
import { useReveal } from "@/components/invitation/reveal";
import { instagramLink } from "@/lib/invitation/links";

type Person = { full: string; nick: string; child: string; parents: string; photo: string; instagram: string; id: string };

function Profile({ person }: { person: Person }) {
  const [reveal, ref] = useReveal();
  const ig = instagramLink(person.instagram);
  return (
    <article className={`profile ${reveal}`} ref={ref}>
      <div className="profile-card">
        <div className="portrait">
          <div className="portrait-inner" id={`portrait-${person.id}`}>
            {/* lazy + prioritas rendah: foto mempelai baru diunduh saat mendekati layar. */}
            <Photo className="sample-photo" loading="lazy" fetchPriority="low" src={person.photo} alt={`Foto ${person.nick}`} />
          </div>
        </div>
        <h3 className="profile-name script">{person.full}</h3>
        <p className="profile-full">
          {"("}
          <span>{person.nick}</span>
          {")"}
        </p>
        <p className="profile-family">
          {person.child}
          <br />
          <span>{person.parents}</span>
        </p>
        {ig.url && (
          <a className="btn" id={`${person.id}-instagram`} href={ig.url} target="_blank" rel="noopener noreferrer">
            <Icon name="instagram" hidden />
            <span className="instagram-handle">{`@${ig.handle}`}</span>
          </a>
        )}
        <div className="profile-flower" aria-hidden="true"></div>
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
    <section className="section couple" id="mempelai">
      <div className={`intro-card ${introReveal}`} id="salam" ref={introRef}>
        <h2 className="script bismillah" lang="ar" dir="rtl">
          {"بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ"}
        </h2>
        <p>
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
      <div className={`and-flower ${andReveal}`} aria-hidden="true" ref={andRef}>
        <span className="and">{"&"}</span>
      </div>
      <Profile person={groom} />
    </section>
  );
}
