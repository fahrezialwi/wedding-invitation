"use client";

import { useInvitation } from "@/components/invitation/context";
import { Icon } from "@/components/invitation/icons";
import { useReveal } from "@/components/invitation/reveal";
import { SplitHeading } from "@/components/invitation/split-heading";
import { button, lead } from "@/components/invitation/ui";
import { cn } from "@/lib/cn";

const ACCOUNTS = [
  { name: "Nur Rachma Puspitasari", account: "0700270238" },
  { name: "Fahrezi Alwi Muhammad", account: "8691338401" },
];

const WA_GIFT = `https://wa.me/6283144573747?text=${encodeURIComponent(
  "Assalamu'alaikum, saya ingin mengonfirmasi pengiriman wedding gift untuk Pipit & Alwi.",
)}`;

// Salin ke clipboard; browser lama memakai textarea sementara.
function useCopy() {
  const { toast } = useInvitation();
  return async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast("Berhasil disalin.");
    } catch {
      const el = document.createElement("textarea");
      el.value = value;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.append(el);
      el.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {}
      el.remove();
      toast(ok ? "Berhasil disalin." : "Salin secara manual: " + value);
    }
  };
}

function CopyButton({ value, label, id }: { value: string; label: string; id?: string }) {
  const copy = useCopy();
  return (
    <button className={button()} id={id} onClick={() => copy(value)}>
      {`${label} `}
      <Icon name="copy" />
    </button>
  );
}

// Teks rekening & alamat: nama tebal, keterangan abu-abu.
const strong = "m-0 font-body text-[14px] leading-[1.5] font-semibold tracking-normal text-inherit";
const muted = "m-0 mb-3 font-body text-[12px] leading-[1.8] font-normal tracking-normal text-[#708168]";
const giftLead = cn(lead, "mx-auto text-center text-[12px] leading-[1.8] text-[#6b7b62]");

export function Gift() {
  const { config: c } = useInvitation();
  const [reveal, ref] = useReveal();
  return (
    <section className="section bg-none px-(--card-gutter) pt-[30px] pb-0 text-[#304c35]" id="hadiah">
      <div
        className={cn(
          reveal,
          "mx-0 mt-0 mb-[25px] w-full max-w-none rounded-[6px_35px] border border-solid border-(--modern-border) border-l-[3px] border-l-[#ac9b63] bg-(--modern-card) px-(--card-padding) pt-8 pb-[35px] text-center shadow-(--modern-shadow)",
        )}
        ref={ref}
      >
        <SplitHeading first="Wedding" second="Gift" className="text-[38px]" />
        <p className={cn(giftLead, "mb-6")}>
          {
            "Tanpa mengurangi rasa hormat, bagi rekan-rekan dan sahabat yang hendak memberikan tanda kasih untuk kami, dapat melalui nomor rekening atau alamat di bawah ini."
          }
        </p>
        <div id="gift-details">
          <div className="mx-0 mt-3 mb-[25px]">
            {c.bank && c.account ? (
              <div id="bank-content">
                <p className="m-0 mb-1.5 font-body text-[12px] font-semibold tracking-normal">{c.bank}</p>
                <p className="m-0 mt-[7px] font-heading text-[30px] leading-[1.5] tracking-[.7px] wrap-anywhere">{c.account}</p>
                <p className="mx-0 mt-[5px] mb-4 font-body text-[10px] leading-[1.5] text-[#71816a]">{c.accountName}</p>
                <CopyButton value={c.account} label="Salin Rekening" id="copy-account" />
              </div>
            ) : (
              <div id="bank-empty">
                {ACCOUNTS.map(({ name, account }) => (
                  <div className="[&+&]:mt-6" key={account}>
                    <div className="flex flex-wrap items-baseline justify-center gap-x-2.5">
                      <p className={strong}>{"BCA"}</p>
                      <p className={cn(strong, "wrap-anywhere")}>{account}</p>
                    </div>
                    <p className={muted}>{name}</p>
                    <CopyButton value={account} label="Salin Rekening" />
                  </div>
                ))}
              </div>
            )}
          </div>
          {c.giftAddress && (
            <div id="gift-address-content" className="mt-7">
              <h3 className={cn(strong, "mb-1.5 text-center")}>{"Alamat Kirim Kado"}</h3>
              <p className={cn(muted, "text-center")}>{c.giftAddress}</p>
              <CopyButton value={c.giftAddress} label="Salin Alamat" id="copy-address" />
            </div>
          )}
        </div>
        <p className={cn(giftLead, "mx-0 mt-8 mb-0")}>
          {
            "Jika sudah mengirimkan tanda kasih, mohon berkenan mengonfirmasi melalui WhatsApp agar dapat kami terima dengan baik. Terima kasih."
          }
        </p>
        <a
          className={button("solid", "relative z-[1] mx-auto mt-3.5 mb-0 flex w-fit [&_svg]:size-4")}
          href={WA_GIFT}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon name="chat" hidden />
          {"Konfirmasi via WhatsApp"}
        </a>
      </div>
    </section>
  );
}

export function Closing() {
  const { config } = useInvitation();
  const [reveal, ref] = useReveal();
  return (
    <>
      <section
        className="section block min-h-svh bg-(image:--cover) bg-center bg-cover px-(--card-gutter) pt-[24svh] pb-[280px]"
        id="penutup"
      >
        <div
          className={cn(
            reveal,
            "rounded-[6px_35px] border border-solid border-(--modern-border) border-l-[3px] border-l-[#ac9b63] bg-(--modern-card) px-(--card-padding) pt-[27px] pb-6 text-center shadow-[0_15px_35px_#304c3509]",
          )}
          ref={ref}
        >
          <h2 className="m-0 mb-[15px] text-center font-body text-[10px] font-medium tracking-[2.8px] uppercase">{"Terima Kasih"}</h2>
          <div className="m-0 mb-5 text-center font-heading text-[41px] leading-[1.2] font-normal tracking-[-1px] [font-synthesis:none] max-[450px]:text-[38px]">
            {`${config.bride} & ${config.groom}`}
          </div>
          {[
            "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan untuk hadir dan memberikan doa restu.",
            "Atas kehadiran dan doa restunya kami ucapkan terima kasih.",
          ].map((text) => (
            <p key={text} className="mx-auto mt-0 mb-[15px] max-w-[340px] text-center font-body text-[12px] leading-[1.8] text-[#6b7b62]">
              {text}
            </p>
          ))}
        </div>
      </section>
      <footer className="bg-[#f7f9f1] px-5 pt-[30px] pb-[45px] text-center text-(--green)">
        <div className="font-heading text-[26px] font-normal tracking-[-.5px] text-[#304c35]">{config.hashtag}</div>
        <p className="font-body text-[10px] leading-[1.9] tracking-normal text-[#6b7b62]">
          {"The Wedding of "}
          <span>{`${config.bride} & ${config.groom}`}</span>
          <br />
          {"Dengan cinta dan doa restu keluarga."}
        </p>
      </footer>
    </>
  );
}
