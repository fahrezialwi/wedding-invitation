"use client";

import { useInvitation } from "@/components/invitation/context";
import { Icon } from "@/components/invitation/icons";
import { Photo } from "@/components/invitation/photo";
import { button } from "@/components/invitation/ui";
import { cn } from "@/lib/cn";
import { couple } from "@/lib/invitation/config";

// Foto besar di sisi kiri layar desktop (tersembunyi di HP, jadi lazy agar tidak diunduh di sana).
export function DesktopHero() {
  const { config } = useInvitation();
  return (
    <aside
      aria-hidden="true"
      className={cn(
        "hidden min-[900px]:fixed min-[900px]:inset-y-0 min-[900px]:right-(--col-w) min-[900px]:left-0 min-[900px]:z-[1] min-[900px]:block",
        "overflow-hidden bg-[#0d100d]",
        "after:pointer-events-none after:absolute after:inset-0 after:content-['']",
        "after:bg-[linear-gradient(20deg,#080a08b3_0%,#080a0840_40%,#080a0800_65%)]",
      )}
    >
      <Photo data-photo="desktopPhoto" src={config.desktopPhoto} alt="" loading="lazy" className="size-full object-cover object-[center_45%]" />
      <div className="absolute bottom-[clamp(32px,6vh,72px)] left-[clamp(32px,4vw,64px)] z-[1] text-white">
        <p className="m-0 mb-2.5 font-body text-[14px] tracking-[.32em] text-[#ffffffd9] uppercase">{"The Wedding Of"}</p>
        <p className="m-0 font-heading text-[clamp(48px,5vw,80px)] leading-[1.05] font-normal text-shadow-[0_2px_24px_#00000059]">
          {couple(config)}
        </p>
      </div>
    </aside>
  );
}

// Teks di atas foto sampul; saat dibuka memudar & sedikit mengecil.
const layer = (opened: boolean) =>
  cn("relative z-[2] [transition:opacity_.45s,scale_.6s]", opened && "scale-[.97] opacity-0");

// Sampul: foto satu layar penuh, nama tamu dari link, dan tombol "Buka Undangan". Setelah batas
// RSVP lewat (atau ?sampul=terimakasih), sampul berganti ucapan terima kasih.
export function Cover({ thanks, hidden, onOpen }: { thanks: boolean; hidden: boolean; onOpen: () => void }) {
  const { config, guest, opened } = useInvitation();
  return (
    <div
      id="cover"
      role="region"
      aria-label="Sampul undangan"
      inert={opened || hidden}
      hidden={hidden}
      className={cn(
        "fixed inset-y-0 left-1/2 z-50 m-0 block h-svh w-[min(450px,100%)] -translate-x-1/2 bg-[#1b221b] text-center",
        "[transition:opacity_1.1s_ease_.25s,visibility_0s_linear_1.35s]",
        "min-[900px]:right-0 min-[900px]:left-auto min-[900px]:w-(--col-w) min-[900px]:translate-x-0",
        opened && "pointer-events-none invisible opacity-0 motion-reduce:hidden",
      )}
    >
      <div
        className={cn(
          "absolute inset-0 flex w-full flex-col items-center gap-0 pt-[13svh] pb-[6svh]",
          // Gradasi gelap di atas foto agar teks putih terbaca.
          "before:pointer-events-none before:absolute before:inset-0 before:z-[1] before:content-['']",
          "before:bg-[linear-gradient(180deg,#0c100c9e_0%,#0c100c47_32%,#0c100c33_55%,#0c100cb8_100%)]",
        )}
      >
        <div className="flex w-[86%] flex-col items-center">
          <div className="photo-spinner absolute inset-0 z-0 size-full min-h-0 overflow-hidden bg-[#1b221b]">
            {/* Prioritas tinggi: foto sampul mulai diunduh sebelum skrip selesai dimuat. */}
            <Photo
              data-photo="coverPhoto"
              sample
              src={config.coverPhoto}
              fetchPriority="high"
              alt="Foto Pipit dan Alwi pada sampul"
              className={cn(
                "size-full object-cover object-[center_55%] [transition:scale_1.4s_cubic-bezier(.2,.7,.2,1),filter_1.4s]",
                opened && "scale-110 [filter:blur(4px)]",
              )}
            />
          </div>
          <p className={cn(layer(opened), "-order-1 m-0 mb-2.5 font-body text-[12px] tracking-[.32em] text-[#ffffffd1] uppercase")}>
            {thanks ? "Terima Kasih" : "The Wedding Of"}
          </p>
          <h1
            className={cn(
              layer(opened),
              "m-0 font-heading text-[clamp(40px,10vw,44px)] leading-[1.05] font-normal tracking-[-1.1px] text-white",
              "text-shadow-[0_2px_18px_#00000059] [font-synthesis:none]",
            )}
          >
            {couple(config)}
          </h1>
        </div>
        <div
          className={cn(
            layer(opened),
            "mt-auto w-[84%] rounded-[18px] border border-solid border-[#ffffff2e] bg-[#12161180] px-5 py-[18px] text-center shadow-[0_10px_40px_#00000040]",
            "[&>p]:text-center",
          )}
        >
          <p className="m-0 mb-1 font-body text-[14px] leading-[1.6] tracking-[.1px] text-[#ffffffb8]">
            {thanks ? "Terima kasih, Bapak/Ibu/Saudara/i" : "Kepada Bapak/Ibu/Saudara/i"}
          </p>
          <p className="m-0 mb-0.5 font-heading text-[21px] leading-[1.4] font-normal tracking-[-.5px] wrap-anywhere text-white">
            {guest.name}
          </p>
          <p className="m-0 font-body text-[14px] leading-[1.6] text-[#ffffffb8]">
            {thanks ? "atas doa dan restu di hari bahagia kami" : "Di Tempat"}
          </p>
        </div>
        <div className={cn(layer(opened), "mt-[18px] whitespace-nowrap")}>
          <button
            id="open-invitation"
            onClick={onOpen}
            className={button(
              "solid",
              cn(
                "min-h-[43px] rounded-[12px] border-0 bg-[#fffdf4] px-[23px] py-[14px] text-[11px] font-medium text-[#304c35]",
                "shadow-[0_8px_24px_#00000040] hover:bg-white hover:shadow-[0_8px_24px_#00000040]",
                "[@media(max-height:650px)]:px-[19px] [@media(max-height:650px)]:py-3 [@media(max-height:650px)]:text-[10px]",
              ),
            )}
          >
            <Icon name="mail" />
            {thanks ? "Lihat Undangan" : "Buka Undangan"}
          </button>
        </div>
      </div>
    </div>
  );
}
