"use client";

import { useInvitation } from "@/components/invitation/context";
import { Icon } from "@/components/invitation/icons";
import { Photo } from "@/components/invitation/photo";
import { couple } from "@/lib/invitation/config";

// Foto besar di sisi kiri layar desktop (tersembunyi di HP, jadi lazy agar tidak diunduh di sana).
export function DesktopHero() {
  const { config } = useInvitation();
  return (
    <aside className="desktop-hero" aria-hidden="true">
      <Photo data-photo="desktopPhoto" src={config.desktopPhoto} alt="" loading="lazy" />
      <div className="desktop-hero-copy">
        <p className="desktop-hero-label">{"The Wedding Of"}</p>
        <p className="desktop-hero-names">{couple(config)}</p>
      </div>
    </aside>
  );
}

// Sampul: nama tamu dari link dan tombol "Buka Undangan". Setelah batas RSVP lewat
// (atau ?sampul=terimakasih), sampul berganti ucapan terima kasih.
export function Cover({ thanks, hidden, onOpen }: { thanks: boolean; hidden: boolean; onOpen: () => void }) {
  const { config, guest, opened } = useInvitation();
  return (
    <div
      className={opened ? "cover opened" : "cover"}
      id="cover"
      role="region"
      aria-label="Sampul undangan"
      inert={opened || hidden}
      hidden={hidden}
    >
      <div className="cover-content">
        <div className="cover-top">
          <div className="cover-photo">
            {/* Prioritas tinggi: foto sampul mulai diunduh sebelum skrip selesai dimuat. */}
            <Photo
              data-photo="coverPhoto"
              className="sample-photo"
              src={config.coverPhoto}
              fetchPriority="high"
              alt="Foto Pipit dan Alwi pada sampul"
            />
          </div>
          <p className="cover-label">{thanks ? "Terima Kasih" : "The Wedding Of"}</p>
          <h1>{couple(config)}</h1>
        </div>
        <div className="cover-greeting">
          <p className="greeting">{thanks ? "Terima kasih, Bapak/Ibu/Saudara/i" : "Kepada Bapak/Ibu/Saudara/i"}</p>
          <p className="guest">{guest.name}</p>
          <p className="at-place">{thanks ? "atas doa dan restu di hari bahagia kami" : "Di Tempat"}</p>
        </div>
        <div className="cover-open">
          <button className="btn" id="open-invitation" onClick={onOpen}>
            <Icon name="mail" />
            {thanks ? "Lihat Undangan" : "Buka Undangan"}
          </button>
        </div>
      </div>
    </div>
  );
}
