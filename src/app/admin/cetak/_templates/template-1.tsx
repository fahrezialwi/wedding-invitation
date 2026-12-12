// Template cetak 1: hijau joglo. Ilustrasi undangan digital (bunga di atas, rumah joglo di bawah),
// judul "Undangan Pernikahan", mempelai, kartu Akad & Resepsi, dan kotak "Kepada Yth.".
import { cn } from "@/lib/cn";
import { config as c, couple, eventLabel, fullDate, type Guest } from "@/lib/invitation/config";
import { mapQrSvg } from "./qr";

const ART = "/assets/6c7330ce2dbc5c74.webp";
const body = "m-0 font-body text-[8.5pt] leading-[1.65] text-[#5d6f58]";
const personName = "m-0 font-heading text-[17pt] leading-[1.2] font-normal tracking-[-.3pt] [font-synthesis:none]";

function Ornament() {
  return (
    <div aria-hidden="true" className="my-[3.5mm] flex items-center justify-center gap-[2.5mm] text-[#ac9b63]">
      <span className="h-px w-[16mm] bg-[linear-gradient(90deg,transparent,#ac9b63)]" />
      <span className="size-[1.6mm] rotate-45 border border-solid border-current" />
      <span className="h-px w-[16mm] bg-[linear-gradient(90deg,#ac9b63,transparent)]" />
    </div>
  );
}

function Person({ full, nick, child, parents }: { full: string; nick: string; child: string; parents: string }) {
  return (
    <div>
      <p className={personName}>{full}</p>
      <p className={personName}>{`(${nick})`}</p>
      <p className={cn(body, "mt-[1mm]")}>
        {child}
        <br />
        {parents}
      </p>
    </div>
  );
}

export async function Template1({ guest }: { guest: Guest }) {
  const qr = await mapQrSvg();
  const groomParents = guest.nasution && c.groomParentsNasution ? c.groomParentsNasution : c.groomParents;
  return (
    <article
      aria-label={`Undangan pernikahan ${couple(c)}`}
      className="print-sheet relative h-[297mm] w-[210mm] shrink-0 overflow-hidden bg-[#f7f8f3] text-[#304c35] shadow-[0_18px_50px_#2a3a2a40]"
    >
      {/* Ilustrasi undangan digital dipotong dua: bunga di atas, rumah joglo di bawah. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[104mm] bg-[length:100%_auto] bg-top bg-no-repeat [mask-image:linear-gradient(#000_62%,transparent)]"
        style={{ backgroundImage: `url(${ART})` }}
      />
      {/* Atap joglo dibuat pudar agar teks di atasnya tetap terbaca. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-[16mm] h-[112mm] bg-[length:100%_auto] bg-bottom bg-no-repeat [mask-image:linear-gradient(transparent,#0003_20%,#0005_36%,#000_52%)]"
        style={{ backgroundImage: `url(${ART})` }}
      />
      <div aria-hidden="true" className="absolute inset-[5mm] rounded-[2mm] border border-solid border-[#ac9b6366]" />

      <div className="absolute inset-x-[20mm] top-[24mm] flex flex-col items-center text-center">
        <p lang="ar" dir="rtl" className="m-0 text-[17pt] leading-[1.4] [font-family:var(--font-arabic),serif]">
          {"بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ"}
        </p>
        <h1 className="m-0 mt-[3mm] font-heading text-[34pt] leading-[1.1] font-normal tracking-[-.8pt] [font-synthesis:none]">
          {"Undangan"}
          <br />
          {"Pernikahan"}
        </h1>
        <Ornament />
        <p className={cn(body, "max-w-[120mm]")}>
          <b className="font-semibold text-[#304c35]">{"Assalamu'alaikum Warahmatullahi Wabarakatuh"}</b>
          <br />
          {"Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan kami:"}
        </p>

        <div className="mt-[5mm]">
          <Person full={c.brideFull} nick={c.bride} child="Putri pertama dari" parents={c.brideParents} />
          <p aria-hidden="true" className="m-0 my-[.5mm] font-heading text-[20pt] leading-none text-[#ac9b63]">
            {"&"}
          </p>
          <Person full={c.groomFull} nick={c.groom} child="Putra pertama dari" parents={groomParents} />
        </div>

        <section className="mt-[5mm] w-[128mm] rounded-[1.5mm_9mm] border border-solid border-[#a6945c55] border-l-[0.9mm] border-l-[#ac9b63] bg-[#fffdf4] px-[8mm] py-[4mm]">
          <h2 className="m-0 font-heading text-[19pt] leading-[1.2] font-normal tracking-[-.4pt] text-[#304c35]">
            {"Akad & Resepsi"}
          </h2>
          <p className="m-0 mt-[1mm] font-body text-[10pt] leading-[1.4] font-semibold">{fullDate(c)}</p>
          <p className={body}>{eventLabel(c)}</p>
          <p className="m-0 mt-[1.5mm] font-body text-[9.5pt] leading-[1.4] font-semibold">{c.venue}</p>
          <p className={body}>{c.address}</p>
          {qr && (
            <div className="mt-[2.5mm] flex items-center justify-center gap-[3mm] text-left">
              <div className="size-[17mm] shrink-0 rounded-[1mm] border border-solid border-[#a9925d] bg-white p-[1.5mm]">
                <div className="size-full [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
              </div>
              <p className={cn(body, "w-[38mm] text-[7.5pt] leading-[1.5]")}>
                <b className="font-semibold text-[#304c35]">{"Pindai untuk lokasi"}</b>
                <br />
                {"Buka petunjuk arah di Google Maps."}
              </p>
            </div>
          )}
        </section>

        <p className={cn(body, "mt-[3.5mm] max-w-[140mm]")}>
          {
            "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu."
          }
          <br />
          <b className="font-semibold text-[#304c35]">{"Wassalamu'alaikum Warahmatullahi Wabarakatuh"}</b>
        </p>

      </div>
      {/* Nama tamu di depan rumah joglo, terpisah dari isi undangan. */}
      <div className="absolute bottom-[26mm] left-1/2 max-w-[140mm] min-w-[96mm] -translate-x-1/2 rounded-[2mm] border border-solid border-[#a9925d] bg-[#fffdf4] px-[7mm] py-[2.5mm] text-center shadow-[0_1mm_4mm_#0000001f]">
        <p className={cn(body, "text-[8pt]")}>{"Kepada Yth. Bapak/Ibu/Saudara/i"}</p>
        <p className="m-0 font-heading text-[14pt] leading-[1.35] font-normal wrap-anywhere text-[#304c35]">
          {guest.invitedTo || <span aria-label="Nama tamu (ditulis tangan)" className="block h-[9mm]" />}
        </p>
        <p className={cn(body, "text-[8pt]")}>{"di Tempat"}</p>
      </div>
    </article>
  );
}
