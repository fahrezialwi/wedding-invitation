import { cn } from "@/lib/cn";

// Ikon garis yang dipakai di seluruh undangan (satu sprite SVG, dipanggil lewat <Icon name>).

export type IconName =
  | "home"
  | "heart"
  | "calendar"
  | "pin"
  | "photo"
  | "mail"
  | "gift"
  | "arrow"
  | "music"
  | "music-off"
  | "play"
  | "play-solo"
  | "pause"
  | "instagram"
  | "chat"
  | "copy"
  | "rings"
  | "branch";

// solid: ikon isi penuh (play/pause), bukan garis.
export function Icon({ name, hidden, solid, className }: { name: IconName; hidden?: boolean; solid?: boolean; className?: string }) {
  return (
    <svg
      className={cn("size-[22px] fill-none stroke-current stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]", className)}
      aria-hidden={hidden || undefined}
    >
      <use href={`#i-${name}`} className={solid ? "fill-current stroke-none" : undefined}></use>
    </svg>
  );
}

// Wadah <symbol>/<filter>: ada di halaman tapi tidak memakan tempat.
const sprite = "absolute size-0 overflow-hidden";

export function IconSprite() {
  return (
    <>
      <svg className={sprite} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <symbol id="i-home" viewBox="0 0 24 24">
            <path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8"></path>
          </symbol>
          <symbol id="i-heart" viewBox="0 0 24 24">
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"></path>
          </symbol>
          <symbol id="i-calendar" viewBox="0 0 24 24">
            <rect x="4" y="5" width="16" height="16" rx="2"></rect>
            <path d="M8 3v4m8-4v4M4 11h16M8 15h2m4 0h2m-8 3h2"></path>
          </symbol>
          <symbol id="i-pin" viewBox="0 0 24 24">
            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"></path>
            <circle cx="12" cy="10" r="2.5"></circle>
          </symbol>
          <symbol id="i-photo" viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="16" rx="2"></rect>
            <circle cx="8" cy="9" r="1.5"></circle>
            <path d="m3 17 5-5 5 4 3-4 5 5"></path>
          </symbol>
          <symbol id="i-mail" viewBox="0 0 24 24">
            <rect x="3" y="5" width="18" height="14" rx="2"></rect>
            <path d="m3 7 9 6 9-6"></path>
          </symbol>
          <symbol id="i-gift" viewBox="0 0 24 24">
            <path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14"></path>
            <path d="M12 7C4 7 5 1 8 2c3 0 4 5 4 5Zm0 0c8 0 7-6 4-5-3 0-4 5-4 5Z"></path>
          </symbol>
          <symbol id="i-arrow" viewBox="0 0 24 24">
            <path d="M12 3v17m-6-6 6 6 6-6"></path>
          </symbol>
          {/* Not balok (musik menyala) & versi dicoret (musik mati); kepala not terisi. */}
          <symbol id="i-music" viewBox="0 0 24 24">
            <path d="M9 18V5l11-2v13M9 9l11-2"></path>
            <ellipse cx="6" cy="18" rx="3" ry="2.5" fill="currentColor"></ellipse>
            <ellipse cx="17" cy="16" rx="3" ry="2.5" fill="currentColor"></ellipse>
          </symbol>
          <symbol id="i-music-off" viewBox="0 0 24 24">
            <path d="M9 18V5l11-2v13M9 9l11-2"></path>
            <ellipse cx="6" cy="18" rx="3" ry="2.5" fill="currentColor"></ellipse>
            <ellipse cx="17" cy="16" rx="3" ry="2.5" fill="currentColor"></ellipse>
            <path d="M3 3l18 18"></path>
          </symbol>
          <symbol id="i-play" viewBox="0 0 24 24">
            <rect x="2.5" y="5" width="19" height="14" rx="4"></rect>
            <path d="M10 9.2v5.6l4.8-2.8z"></path>
          </symbol>
          <symbol id="i-play-solo" viewBox="0 0 24 24">
            <path d="M8 5.5v13l10.5-6.5z"></path>
          </symbol>
          <symbol id="i-pause" viewBox="0 0 24 24">
            <rect x="6.5" y="5" width="3.5" height="14" rx="1"></rect>
            <rect x="14" y="5" width="3.5" height="14" rx="1"></rect>
          </symbol>
          <symbol id="i-instagram" viewBox="0 0 24 24">
            <rect x="3" y="3" width="18" height="18" rx="5"></rect>
            <circle cx="12" cy="12" r="4.2"></circle>
            <circle cx="17.4" cy="6.6" r="0.6"></circle>
          </symbol>
          <symbol id="i-chat" viewBox="0 0 24 24">
            <path d="M20.5 11.6a8.4 8.4 0 0 1-12.4 7.4L3.5 20.5l1.6-4.4A8.4 8.4 0 1 1 20.5 11.6z"></path>
          </symbol>
          <symbol id="i-copy" viewBox="0 0 24 24">
            <rect x="8" y="8" width="12" height="13" rx="2"></rect>
            <path d="M16 8V3H3v13h5"></path>
          </symbol>
          <symbol id="i-rings" viewBox="0 0 24 24">
            <circle cx="8" cy="14" r="6"></circle>
            <circle cx="16" cy="14" r="6"></circle>
            <path d="m5 4 3-2 3 2-3 4-3-4Zm8 0 3-2 3 2-3 4-3-4Z"></path>
          </symbol>
          <symbol id="i-branch" viewBox="0 0 160 230">
            <path d="M40 230C50 180 65 130 120 20" fill="none" stroke="currentColor" strokeWidth="1.2"></path>
            <g fill="currentColor">
              <path d="M53 188c-35-12-37-28-37-28 31-2 40 16 37 28Zm11-30c28 7 47-8 49-20-26-3-42 4-49 20Zm13-29c-28-8-34-25-34-29 23-1 39 11 34 29Zm15-29c27 5 42-12 43-24-25 2-39 10-43 24Zm12-27c-25-6-26-23-26-27 18 0 29 9 26 27Zm10-28c21 2 30-13 30-23-18 2-27 10-30 23Z"></path>
            </g>
          </symbol>
        </defs>
      </svg>
      {/* Filter "sample-green": foto contoh diwarnai ulang ke nuansa zaitun. */}
      <svg className={sprite} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <filter id="sample-green" colorInterpolationFilters="sRGB">
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4 0 4 0 -0.05"
              result="blueMask"
            ></feColorMatrix>
            <feColorMatrix in="SourceGraphic" type="hueRotate" values="-100" result="greenVersion"></feColorMatrix>
            <feComposite in="greenVersion" in2="blueMask" operator="in" result="greenOnly"></feComposite>
            <feComposite in="SourceGraphic" in2="blueMask" operator="out" result="originalRest"></feComposite>
            <feComposite in="greenOnly" in2="originalRest" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"></feComposite>
          </filter>
        </defs>
      </svg>
    </>
  );
}
