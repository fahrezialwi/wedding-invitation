// Template cetak 2: booklet klasik 4 halaman A5 (lihat booklet.tsx). Tata letak mengikuti
// undangan lipat pada umumnya: sampul depan foto + nama, halaman dalam berisi teks (mempelai di
// kiri; waktu, tempat & keluarga yang berbahagia di kanan), nama tamu di bawah foto sampul depan,
// sampul belakang berisi denah lokasi dengan QR Google Maps.
// Huruf, warna, dan hiasan memakai milik undangan digital.
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { config as c, couple, weddingDate, type Guest } from "@/lib/invitation/config";
import { Booklet, Page } from "./booklet";
import { mapQrSvg } from "./qr";

const ART = "/assets/6c7330ce2dbc5c74.webp";
const GOLD = "#ac9b63";
const body = "m-0 font-body text-[7.5pt] leading-[1.65] text-[#5d6f58]";
const strong = "font-semibold text-[#304c35]";
const heading = "m-0 font-heading font-normal text-[#304c35] [font-synthesis:none]";
const names = cn(heading, "text-[19pt] leading-[1.15] tracking-[-.3pt]");

// "H. Muhammad Fahmi & Hj. Nunung Nurramah" -> "Bapak H. Muhammad Fahmi & Ibu Hj. Nunung Nurramah".
const withTitles = (parents: string) => {
  const [father, mother] = parents.split(" & ");
  return mother ? `Bapak ${father} & Ibu ${mother}` : parents;
};

const dateParts = () => {
  const fmt = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", ...o }).format(weddingDate(c));
  return { day: fmt({ weekday: "long" }), date: fmt({ day: "numeric" }), monthYear: fmt({ month: "long", year: "numeric" }) };
};

// Hiasan bunga di dua sudut luar halaman (atas & bawah), diambil dari ilustrasi undangan digital.
function Corners({ side }: { side: "left" | "right" }) {
  const x = side === "left" ? "0" : "100%";
  const mask = (y: string): CSSProperties => {
    const m = `radial-gradient(ellipse 46mm 64mm at ${x} ${y}, #000 55%, transparent 100%)`;
    return { backgroundImage: `url(${ART})`, maskImage: m, WebkitMaskImage: m };
  };
  return (
    <>
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[72mm] bg-[length:100%_auto] bg-top bg-no-repeat" style={mask("0")} />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[72mm] bg-[length:100%_auto] bg-bottom bg-no-repeat" style={mask("100%")} />
    </>
  );
}

function Ornament({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex items-center justify-center gap-[2mm]", className)} style={{ color: GOLD }}>
      <span className="h-px w-[14mm] bg-[linear-gradient(90deg,transparent,#ac9b63)]" />
      <span className="size-[1.3mm] rotate-45 border border-solid border-current" />
      <span className="h-px w-[14mm] bg-[linear-gradient(90deg,#ac9b63,transparent)]" />
    </div>
  );
}

// Isi halaman: kolom tengah di antara hiasan sudut, rata tengah secara vertikal.
function Content({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("absolute inset-x-[19mm] inset-y-[20mm] flex flex-col items-center justify-center text-center", className)}>{children}</div>;
}

// Hal. 1: sampul depan. Judul & nama di atas, foto berbingkai lengkung, lalu nama tamu.
function Cover({ guest }: { guest: Guest }) {
  const { day, date, monthYear } = dateParts();
  return (
    <Page label="Halaman 1: sampul depan">
      <Corners side="right" />
      <Content className="justify-start pt-[1mm]">
        <p className="m-0 font-body text-[7.5pt] leading-[1.4] font-semibold tracking-[.32em] text-[#7d8a63] uppercase">
          {"The Wedding of"}
        </p>
        <h1 className={cn(heading, "mt-[2mm] text-[30pt] leading-[1.05] tracking-[-.8pt]")}>{couple(c)}</h1>
        <p className={cn(body, "mt-[1.5mm] text-[8.5pt] tracking-[.06em]", strong)}>{`${day}, ${date} ${monthYear}`}</p>
        <div className="mt-[5mm] h-[94mm] w-[72mm] overflow-hidden rounded-[36mm_36mm_2mm_2mm] border border-solid border-[#a9925d] bg-[#ddd] shadow-[2.5mm_3mm_0_#c8b88d33]">
          <img src={c.coverPhoto} alt={`Foto ${couple(c)}`} className="size-full origin-[50%_74%] scale-[1.85] object-cover object-[center_55%]" />
        </div>
        <div className="mt-[13mm] w-[90mm] rounded-[2mm] border border-solid border-[#a9925d] bg-[#fffdf4] px-[6mm] py-[3mm]">
          <p className={cn(body, "text-[7.5pt]")}>{"Kepada Yth. Bapak/Ibu/Saudara/i"}</p>
          <p className={cn(heading, "mt-[.5mm] text-[13.5pt] leading-[1.35] wrap-anywhere")}>
            {guest.invitedTo || <span aria-label="Nama tamu (ditulis tangan)" className="block h-[9mm]" />}
          </p>
          <p className={cn(body, "text-[7.5pt]")}>{"di Tempat"}</p>
        </div>
        <p className={cn(body, "mt-[2mm] text-[6.5pt] italic")}>{"Mohon maaf apabila ada kesalahan penulisan nama dan gelar."}</p>
      </Content>
    </Page>
  );
}

function Person({ full, nick, child, parents }: { full: string; nick: string; child: string; parents: string }) {
  return (
    <div>
      <p className={names}>{full}</p>
      <p className={cn(heading, "mt-[.5mm] text-[11pt] leading-[1.2] text-[#7d8a63]")}>{`(${nick})`}</p>
      <p className={cn(body, "mt-[1.5mm]")}>
        {child}
        <br />
        <b className={strong}>{withTitles(parents)}</b>
      </p>
    </div>
  );
}

// Hal. 2: doa pembuka dan kedua mempelai, ditutup ayat Ar-Rum 21.
function Couple({ guest }: { guest: Guest }) {
  const groomParents = guest.nasution && c.groomParentsNasution ? c.groomParentsNasution : c.groomParents;
  return (
    <Page label="Halaman 2: mempelai">
      <Corners side="left" />
      <Content>
        <p lang="ar" dir="rtl" className="m-0 text-[15pt] leading-[1.4] [font-family:var(--font-arabic),serif]">
          {"بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ"}
        </p>
        <p className={cn(body, "mt-[3mm] max-w-[88mm] italic")}>
          {
            "Maha Suci Allah yang telah menciptakan makhluk-Nya berpasang-pasangan. Ya Allah, perkenankanlah kami merangkaikan kasih sayang yang Engkau ciptakan di antara putra-putri kami:"
          }
        </p>
        <div className="mt-[7mm]">
          <Person full={c.brideFull} nick={c.bride} child="Putri pertama dari" parents={c.brideParents} />
          <p aria-hidden="true" className="m-0 my-[3mm] font-heading text-[24pt] leading-none" style={{ color: GOLD }}>
            {"&"}
          </p>
          <Person full={c.groomFull} nick={c.groom} child="Putra pertama dari" parents={groomParents} />
        </div>
        <Ornament className="mt-[8mm] mb-[4mm]" />
        <p className={cn(body, "max-w-[96mm] text-[7pt] italic")}>
          {
            "“Di antara tanda-tanda (kebesaran)-Nya ialah bahwa Dia menciptakan pasangan-pasangan untukmu dari (jenis) dirimu sendiri agar kamu merasa tenteram kepadanya. Dia menjadikan di antaramu rasa cinta dan kasih sayang.”"
          }
        </p>
        <p className={cn(body, "mt-[1mm] text-[7pt] font-semibold tracking-[.05em]")}>{"QS. Ar-Rum: 21"}</p>
      </Content>
    </Page>
  );
}

// Hal. 3: salam, blok tanggal (hari | tanggal | pukul), tempat, penutup, dan keluarga.
function Event() {
  const { day, date, monthYear } = dateParts();
  const divider = "self-stretch w-px bg-[#ac9b6399]";
  return (
    <Page label="Halaman 3: acara">
      <Corners side="right" />
      <Content>
        <p className={cn(body, strong)}>{"Assalamu'alaikum Warahmatullahi Wabarakatuh"}</p>
        <p className={cn(body, "mt-[2mm] max-w-[88mm]")}>
          {
            "Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami yang insya Allah akan dilaksanakan pada:"
          }
        </p>

        <p className="m-0 mt-[6mm] font-body text-[7.5pt] leading-[1.4] font-semibold tracking-[.28em] text-[#7d8a63] uppercase">
          {"Akad & Resepsi"}
        </p>
        <div className="mt-[3mm] flex items-center justify-center gap-[4.5mm]">
          <p className={cn(heading, "w-[26mm] text-right text-[16pt] leading-[1.1]")}>{day}</p>
          <span className={divider} />
          <div>
            <p className={cn(heading, "text-[34pt] leading-none")}>{date}</p>
            <p className={cn(body, "mt-[1mm] text-[7pt] font-semibold tracking-[.05em]")}>{monthYear}</p>
          </div>
          <span className={divider} />
          <div className="w-[26mm] text-left">
            <p className={cn(body, "text-[7pt]")}>{"Pukul"}</p>
            <p className={cn(heading, "text-[16pt] leading-[1.1]")}>{c.akadStart.replace(":", ".")}</p>
            <p className={cn(body, "text-[7pt]")}>{"WIB – selesai"}</p>
          </div>
        </div>

        <p className={cn(body, "mt-[5mm]")}>{"Bertempat di"}</p>
        <p className="m-0 font-body text-[9pt] leading-[1.4] font-semibold">{c.venue}</p>
        <p className={body}>{c.address}</p>

        <Ornament className="my-[5mm]" />
        <p className={body}>
          {
            "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu kepada kedua mempelai."
          }
        </p>
        <p className={cn(body, "mt-[2mm]", strong)}>{"Wassalamu'alaikum Warahmatullahi Wabarakatuh"}</p>

        <p className={cn(body, "mt-[6mm]")}>{"Kami yang berbahagia,"}</p>
        <div className="mt-[2mm] grid w-full grid-cols-2 gap-[5mm]">
          <p className={cn(body, "text-[7pt]", strong)}>{`Kel. ${withTitles(c.brideParents)}`}</p>
          <p className={cn(body, "text-[7pt]", strong)}>{`Kel. ${withTitles(c.groomParents)}`}</p>
        </div>
        <p className={cn(heading, "mt-[3mm] text-[17pt] leading-[1.2]")}>{couple(c)}</p>
      </Content>
    </Page>
  );
}

// Denah garis (tidak berskala). Posisi jalan, sungai, dan kota diambil dari data OpenStreetMap di
// sekitar koordinat link Google Maps (-7.4522074, 109.5067456): lokasi di tepi Jl. Raya Mandiraja
// (jalan nasional 15) ±1,5 km barat pusat Mandiraja dan ±7 km timur Klampok. Ke barat jalan ini
// menuju Purwokerto; dari Klampok ke utara lewat Bukateja (menyeberang Serayu) ke Purbalingga;
// ke timur lewat Purwanegara ke Banjarnegara. Sungai Serayu sejajar di utara jalan. Patokan dari
// pemilik acara: dekat Masjid Al-Istiqomah Bantar (posisi ikonnya di denah hanya perkiraan).
const INK = "#304c35";
const MUTED = "#7d8a63";
const RIVER = "#8fb3c4";

function Town({ x, y, label, dy = 30, anchor = "middle", big }: { x: number; y: number; label: string; dy?: number; anchor?: "start" | "middle" | "end"; big?: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={big ? 11 : 8} fill="#fffdf4" stroke={INK} strokeWidth={4} />
      <text x={x} y={y + dy} textAnchor={anchor} fontSize={big ? 25 : 21} fontWeight={big ? 600 : 500} fill={INK}>
        {label}
      </text>
    </g>
  );
}

// Label arah di ujung jalan: panah + nama kota tujuan.
function Direction({ x, y, label, sub, anchor }: { x: number; y: number; label: string; sub?: string; anchor: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fill={INK}>
      <tspan fontSize={25} fontWeight={700}>
        {label}
      </tspan>
      {sub && (
        <tspan x={x} dy={24} fontSize={18} fill={MUTED}>
          {sub}
        </tspan>
      )}
    </text>
  );
}

function Denah() {
  const road = { fill: "none", stroke: INK, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 60 1000 740" className="size-full font-body" role="img" aria-label="Denah lokasi acara">
      <defs>
        <marker id="denah-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill={INK} />
        </marker>
      </defs>

      {/* Sungai Serayu, sejajar di utara jalan raya. */}
      <path
        d="M0 420 C60 395 90 440 150 410 S250 365 300 385 S420 400 470 355 S580 330 640 345 S760 330 800 285 S900 255 1000 215"
        fill="none"
        stroke={RIVER}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <text x={330} y={345} fontSize={20} fontStyle="italic" fill="#5f8799" textAnchor="middle">
        {"Sungai Serayu"}
      </text>

      {/* Jalan ke Purbalingga: dari Klampok ke utara lewat Bukateja. */}
      <path d="M170 590 L150 470 L125 140" {...road} strokeWidth={9} markerEnd="url(#denah-arrow)" />
      <rect x={128} y={392} width={36} height={24} rx={3} fill="#fffdf4" stroke={INK} strokeWidth={3} transform="rotate(-6 146 404)" />
      <text x={178} y={410} fontSize={16} fill={MUTED}>
        {"jembatan"}
      </text>
      <Town x={129} y={250} label="" />
      <text x={152} y={257} fontSize={21} fontWeight={500} fill={INK}>
        {"Bukateja"}
      </text>
      <Direction x={150} y={130} label="Purbalingga" sub="lewat Bukateja" anchor="start" />

      {/* Jalan raya nasional: Purwokerto – Klampok – Mandiraja – Banjarnegara. */}
      <path d="M50 640 L170 590 L330 545 L470 520 L700 525 L790 520 L960 360" {...road} strokeWidth={14} markerStart="url(#denah-arrow)" markerEnd="url(#denah-arrow)" />
      <text x={262} y={612} fontSize={17} fill={MUTED} textAnchor="middle">
        {"Jl. Raya Mandiraja"}
      </text>

      <Town x={170} y={590} label="Klampok" dy={42} big />
      <Town x={360} y={539} label="Kertayasa" dy={-22} />
      <Town x={790} y={520} label="Mandiraja" dy={44} big />
      <Town x={880} y={436} label="" />
      <text x={866} y={426} fontSize={20} fontWeight={500} fill={INK} textAnchor="end">
        {"Purwanegara"}
      </text>

      <Direction x={30} y={705} label="← Purwokerto" anchor="start" />
      <Direction x={980} y={300} label="Banjarnegara →" anchor="end" />

      {/* Jarak (perkiraan, mengikuti jalan). */}
      <text x={420} y={660} fontSize={18} fill={MUTED} textAnchor="middle">
        {"± 7 km dari Klampok"}
      </text>
      <text x={810} y={645} fontSize={18} fill={MUTED} textAnchor="middle">
        {"± 1,5 km dari Mandiraja"}
      </text>

      {/* Patokan di atas jalan: Masjid Al-Istiqomah Bantar, dekat lokasi acara. */}
      <g transform="translate(535 506)" fill={INK}>
        <path d="M-18 0V-14Q-18-30 0-36Q18-30 18-14V0Z" />
        <path d="M0-36V-44" stroke={INK} strokeWidth={2.5} />
        <circle cx={0} cy={-47} r={3.5} />
        <rect x={23} y={-40} width={7} height={40} />
        <path d="M21.5-40L26.5-49L31.5-40Z" />
      </g>
      <text x={545} y={438} textAnchor="middle" fontSize={19} fontWeight={600} fill={INK}>
        {"Masjid Al-Istiqomah Bantar"}
      </text>

      {/* Lokasi acara: pin di jalan, labelnya di bawah jalan. */}
      <g transform="translate(610 522)">
        <path d="M0 0C-8-14-26-26-26-46A26 26 0 0 1 26-46C26-26 8-14 0 0z" fill="#b3261e" stroke="#fffdf4" strokeWidth={3} />
        <circle cx={0} cy={-46} r={9} fill="#fffdf4" />
      </g>
      <g transform="translate(600 600)">
        <rect x={-150} y={-38} width={300} height={50} rx={25} fill="#fffdf4" stroke={INK} strokeWidth={2.5} />
        <text x={0} y={-6} textAnchor="middle" fontSize={21} fontWeight={700} fill={INK}>
          {c.venue}
        </text>
      </g>

      {/* Mata angin. */}
      <g transform="translate(930 130)" fill={INK}>
        <path d="M0 -42 L14 0 L0 -10 L-14 0z" />
        <text x={0} y={30} textAnchor="middle" fontSize={22} fontWeight={700}>
          {"U"}
        </text>
      </g>
      <text x={985} y={788} fontSize={13} fill={MUTED} textAnchor="end">
        {"Denah tidak berskala · data jalan © OpenStreetMap"}
      </text>
    </svg>
  );
}

// Hal. 4: sampul belakang berisi denah lokasi dan QR yang membuka link Google Maps undangan.
async function Back() {
  const qr = await mapQrSvg();
  return (
    <Page label="Halaman 4: denah lokasi">
      <Corners side="left" />
      <Content>
        <h2 className={cn(heading, "text-[22pt] leading-[1.1] tracking-[-.5pt]")}>{"Denah Lokasi"}</h2>
        <p className="m-0 mt-[1.5mm] font-body text-[7pt] leading-[1.4] font-semibold tracking-[.28em] text-[#7d8a63] uppercase">
          {"Akad & Resepsi"}
        </p>
        <div className="mt-[5mm] h-[73mm] w-[98mm] overflow-hidden rounded-[2mm] border border-solid border-[#a9925d] bg-[#fffdf4] shadow-[2.5mm_3mm_0_#c8b88d33]">
          <Denah />
        </div>
        <p className="m-0 mt-[5mm] font-body text-[9pt] leading-[1.4] font-semibold">{c.venue}</p>
        <p className={cn(body, "max-w-[96mm]")}>{c.address}</p>
        <p className={cn(body, "mt-[1mm]")}>
          {"Patokan: "}
          <b className={strong}>{"dekat Masjid Al-Istiqomah Bantar"}</b>
        </p>
        {qr && (
          <div className="mt-[5mm] flex items-center gap-[4mm] text-left">
            <div className="size-[22mm] shrink-0 rounded-[1.5mm] border border-solid border-[#a9925d] bg-[#fffdf4] p-[2mm]">
              <div className="size-full [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
            </div>
            <p className={cn(body, "w-[44mm]")}>
              <b className={strong}>{"Pindai untuk petunjuk arah"}</b>
              <br />
              {"Buka kamera HP dan arahkan ke kode ini untuk membuka lokasi di Google Maps."}
            </p>
          </div>
        )}
      </Content>
    </Page>
  );
}

export function Template2({ guest }: { guest: Guest }) {
  return (
    <Booklet
      outside={[<Back key="4" />, <Cover key="1" guest={guest} />]}
      inside={[<Couple key="2" guest={guest} />, <Event key="3" />]}
    />
  );
}
