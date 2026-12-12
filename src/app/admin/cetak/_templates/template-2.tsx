// Template cetak 2: booklet. Satu lembar A4 lanskap dicetak bolak-balik (balik di sisi pendek),
// lalu dilipat dua menjadi 4 halaman A5:
//   sisi luar  = [hal. 4 sampul belakang | hal. 1 sampul depan]
//   sisi dalam = [hal. 2 salam & mempelai | hal. 3 ayat, acara, hadiah]
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { config as c, couple, eventLabel, fullDate, type Guest } from "@/lib/invitation/config";
import { instagramLink } from "@/lib/invitation/links";
import { BEHIND_STORY } from "@/lib/invitation/story";

const ART = "/assets/6c7330ce2dbc5c74.webp";
const GOLD = "#ac9b63";
const body = "m-0 font-body text-[7.5pt] leading-[1.6] text-[#5d6f58]";
const strong = "font-semibold text-[#304c35]";
const heading = "m-0 font-heading font-normal text-[#304c35] [font-synthesis:none]";

// Satu halaman A5 (setengah lembar).
function Page({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  return (
    <section aria-label={label} className={cn("relative h-full w-[148.5mm] shrink-0 overflow-hidden", className)}>
      {children}
    </section>
  );
}

// Lembar A4 lanskap berisi dua halaman A5. Garis lipat hanya tampil di layar.
function Sheet({ children, label }: { children: ReactNode; label: string }) {
  return (
    <article
      aria-label={label}
      className="print-sheet is-landscape relative flex h-[210mm] w-[297mm] shrink-0 overflow-hidden bg-[#f7f8f3] text-[#304c35] shadow-[0_18px_50px_#2a3a2a40]"
    >
      {children}
      <div aria-hidden="true" className="no-print absolute inset-y-0 left-1/2 border-l border-dashed border-[#30403055]" />
    </article>
  );
}

function SideLabel({ children }: { children: ReactNode }) {
  return <p className="no-print m-0 mt-6 mb-2 font-body text-[12px] font-semibold text-[#304c35]">{children}</p>;
}

// Hiasan bunga dari ilustrasi undangan digital: sudut atas dan barisan bunga bawah.
function Flowers() {
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[64mm] bg-[length:100%_auto] bg-top bg-no-repeat [mask-image:linear-gradient(#000_60%,transparent)]"
        style={{ backgroundImage: `url(${ART})` }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-[3mm] h-[30mm] bg-[length:100%_auto] bg-bottom bg-no-repeat [mask-image:linear-gradient(transparent,#000_60%)]"
        style={{ backgroundImage: `url(${ART})` }}
      />
      <div aria-hidden="true" className="absolute inset-[5mm] rounded-[2mm] border border-solid border-[#ac9b6355]" />
    </>
  );
}

function Ornament({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex items-center justify-center gap-[2mm]", className)} style={{ color: GOLD }}>
      <span className="h-px w-[12mm] bg-[linear-gradient(90deg,transparent,#ac9b63)]" />
      <span className="size-[1.3mm] rotate-45 border border-solid border-current" />
      <span className="h-px w-[12mm] bg-[linear-gradient(90deg,#ac9b63,transparent)]" />
    </div>
  );
}

// Hal. 1: sampul depan. Foto penuh, nama mempelai, tanggal, dan nama tamu.
function Cover({ guest }: { guest: Guest }) {
  return (
    <Page label="Halaman 1: sampul depan" className="bg-[#1b221b] text-white">
      <img src={c.heroPhoto} alt={`Foto ${couple(c)}`} className="absolute inset-0 size-full object-cover object-[center_30%]" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,#0c100c55_0%,#0c100c00_22%,#0c100c10_45%,#0c100cd9_74%,#0c100cf2_100%)]"
      />
      <div aria-hidden="true" className="absolute inset-[5mm] rounded-[2mm] border border-solid border-[#ffffff55]" />
      <div className="absolute inset-x-[12mm] bottom-[14mm] flex flex-col items-center text-center">
        <p className="m-0 font-body text-[7.5pt] leading-[1.4] font-semibold tracking-[.32em] text-[#ffffffd9] uppercase">
          {"Undangan Pernikahan"}
        </p>
        <h1 className="m-0 mt-[2mm] font-heading text-[34pt] leading-[1.05] font-normal tracking-[-1pt] text-white [font-synthesis:none]">
          {couple(c)}
        </h1>
        <p className="m-0 mt-[2mm] font-body text-[9pt] leading-[1.4] tracking-[.08em] text-[#ffffffe0]">{fullDate(c)}</p>
        <div className="mt-[7mm] w-full rounded-[2mm] border border-solid border-[#ffffff40] bg-[#12161199] px-[6mm] py-[3mm]">
          <p className="m-0 font-body text-[7.5pt] leading-[1.5] text-[#ffffffc2]">{"Kepada Yth. Bapak/Ibu/Saudara/i"}</p>
          <p className="m-0 font-heading text-[13pt] leading-[1.35] font-normal wrap-anywhere text-white">
            {guest.invitedTo || "..............................................."}
          </p>
          <p className="m-0 font-body text-[7.5pt] leading-[1.5] text-[#ffffffc2]">{"di Tempat"}</p>
        </div>
      </div>
    </Page>
  );
}

function Person({ photo, full, nick, child, parents, instagram }: {
  photo: string;
  full: string;
  nick: string;
  child: string;
  parents: string;
  instagram: string;
}) {
  const ig = instagramLink(instagram);
  return (
    <div className="flex w-[58mm] flex-col items-center text-center">
      <div className="h-[64mm] w-[48mm] overflow-hidden rounded-[24mm_24mm_2mm_2mm] border border-solid border-[#a9925d] bg-[#ddd] shadow-[2mm_2.5mm_0_#c8b88d33]">
        <img src={photo} alt={`Foto ${nick}`} className="size-full object-cover object-[center_20%]" />
      </div>
      <p className={cn(heading, "mt-[3.5mm] text-[12.5pt] leading-[1.2]")}>{full}</p>
      <p className={cn(heading, "text-[12.5pt] leading-[1.2]")}>{`(${nick})`}</p>
      <p className={cn(body, "mt-[1.5mm] text-[7pt] leading-[1.5]")}>
        {child}
        <br />
        {parents}
      </p>
      {ig.handle && <p className={cn(body, "mt-[1mm] text-[7pt] font-semibold text-[#7d8a63]")}>{`Instagram: @${ig.handle}`}</p>}
    </div>
  );
}

// Hal. 2: salam pembuka dan kedua mempelai dengan foto.
function Couple({ guest }: { guest: Guest }) {
  const groomParents = guest.nasution && c.groomParentsNasution ? c.groomParentsNasution : c.groomParents;
  return (
    <Page label="Halaman 2: mempelai">
      <Flowers />
      <div className="absolute inset-x-[10mm] top-[18mm] flex flex-col items-center text-center">
        <p lang="ar" dir="rtl" className="m-0 text-[15pt] leading-[1.4] [font-family:var(--font-arabic),serif]">
          {"بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ"}
        </p>
        <p className={cn(body, "mt-[3mm] max-w-[86mm]")}>
          <b className={strong}>{"Assalamu'alaikum Warahmatullahi Wabarakatuh"}</b>
          <br />
          {
            "Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan kami. Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu."
          }
        </p>
        <Ornament className="my-[4mm]" />
        <div className="flex items-start justify-center gap-[2mm]">
          <Person
            photo={c.bridePhoto}
            full={c.brideFull}
            nick={c.bride}
            child="Putri pertama dari"
            parents={c.brideParents}
            instagram={c.brideInstagram}
          />
          <p aria-hidden="true" className="m-0 mt-[26mm] font-heading text-[20pt] leading-none" style={{ color: GOLD }}>
            {"&"}
          </p>
          <Person
            photo={c.groomPhoto}
            full={c.groomFull}
            nick={c.groom}
            child="Putra pertama dari"
            parents={groomParents}
            instagram={c.groomInstagram}
          />
        </div>
      </div>
    </Page>
  );
}

const card =
  "w-full rounded-[1.5mm_7mm] border border-solid border-[#a6945c55] border-l-[0.8mm] border-l-[#ac9b63] bg-[#fffdf4] px-[6mm] py-[3.5mm]";

// Hal. 3: ayat, waktu & tempat acara, alamat hadiah, salam penutup.
function Event() {
  return (
    <Page label="Halaman 3: acara">
      <Flowers />
      <div className="absolute inset-x-[16mm] top-[18mm] flex flex-col items-center text-center">
        <p className={cn(heading, "text-[17pt] leading-[1.2]")}>{"Save the Date"}</p>
        <p className={cn(body, "mt-[2.5mm] max-w-[80mm] text-[7pt] italic")}>
          {
            "“Di antara tanda-tanda (kebesaran)-Nya ialah bahwa Dia menciptakan pasangan-pasangan untukmu dari (jenis) dirimu sendiri agar kamu merasa tenteram kepadanya. Dia menjadikan di antaramu rasa cinta dan kasih sayang. Sesungguhnya pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir.”"
          }
        </p>
        <p className={cn(body, "mt-[1.5mm] text-[7pt] font-semibold tracking-[.05em]")}>{"QS. Ar-Rum: 21"}</p>
        <Ornament className="my-[4mm]" />

        <section className={card}>
          <h2 className={cn(heading, "text-[16pt] leading-[1.2]")}>{"Akad & Resepsi"}</h2>
          <p className="m-0 mt-[1mm] font-body text-[9pt] leading-[1.4] font-semibold">{fullDate(c)}</p>
          <p className={body}>{eventLabel(c)}</p>
          <p className="m-0 mt-[2mm] font-body text-[8.5pt] leading-[1.4] font-semibold">{c.venue}</p>
          <p className={body}>{c.address}</p>
        </section>

        {c.giftAddress && (
          <section className={cn(card, "mt-[3.5mm]")}>
            <h2 className={cn(heading, "text-[13pt] leading-[1.2]")}>{"Tanda Kasih"}</h2>
            <p className={cn(body, "mt-[1mm] text-[7pt]")}>
              {"Doa restu Anda adalah karunia terindah bagi kami. Bila ingin mengirimkan tanda kasih, dapat dikirim ke:"}
            </p>
            <p className={cn(body, "mt-[1mm] text-[7.5pt]", strong)}>{c.giftAddress}</p>
          </section>
        )}

        <p className={cn(body, "mt-[4mm]")}>
          {"Atas kehadiran dan doa restunya, kami ucapkan terima kasih."}
          <br />
          <b className={strong}>{"Wassalamu'alaikum Warahmatullahi Wabarakatuh"}</b>
        </p>
      </div>
    </Page>
  );
}

// Hal. 4: sampul belakang. Monogram, Our Story, tiga foto, dan keluarga yang mengundang.
function Back() {
  const photos = [c.gallery[4], c.gallery[5], c.gallery[13]].filter(Boolean);
  return (
    <Page label="Halaman 4: sampul belakang">
      <Flowers />
      <div className="absolute inset-x-[16mm] top-[20mm] flex flex-col items-center text-center">
        <img src="/assets/ap-monogram.png" alt="" className="h-[17mm] w-auto" />
        <p className={cn(heading, "mt-[3mm] text-[17pt] leading-[1.2]")}>{"Our Story"}</p>
        {BEHIND_STORY.map((text) => (
          <p key={text} className={cn(body, "mt-[1.5mm] max-w-[84mm] text-[7pt]")}>
            {text}
          </p>
        ))}
        <div className="mt-[4mm] flex gap-[2mm]">
          {photos.map((src) => (
            <div key={src} className="h-[50mm] w-[37mm] overflow-hidden rounded-[1.5mm] border border-solid border-[#a9925d]">
              <img src={src} alt="" className="size-full object-cover" />
            </div>
          ))}
        </div>
        <p className={cn(body, "mt-[6mm]")}>{"Kami yang berbahagia,"}</p>
        <p className={cn(heading, "text-[15pt] leading-[1.25]")}>{couple(c)}</p>
        <p className={cn(body, "text-[7pt]")}>{"beserta keluarga besar"}</p>
      </div>
    </Page>
  );
}

export function Template2({ guest }: { guest: Guest }) {
  return (
    <>
      <SideLabel>{"Sisi luar: halaman 4 (sampul belakang) | halaman 1 (sampul depan)"}</SideLabel>
      <Sheet label="Sisi luar booklet">
        <Back />
        <Cover guest={guest} />
      </Sheet>
      <SideLabel>{"Sisi dalam: halaman 2 | halaman 3"}</SideLabel>
      <Sheet label="Sisi dalam booklet">
        <Couple guest={guest} />
        <Event />
      </Sheet>
    </>
  );
}
