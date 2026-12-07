import wedding from "@/config/wedding.json";
import {
  InvitationBackground,
  SectionHome,
  SectionMempelai,
  SectionTanggal,
  SectionAcara,
  SectionPhotobooth,
  SectionLive,
  SectionGaleri,
  SectionHadiah,
  SectionRsvp,
  SectionBehindStory,
  SectionPenutup,
  InvitationFooter,
} from "@/components/invitation/invitation-sections";

export default function Invitation() {
  return (
    <>
      <noscript>{"Aktifkan JavaScript untuk membuka undangan."}</noscript>
      <svg
        className="icon-sprite"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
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
          <symbol id="i-music" viewBox="0 0 24 24">
            <path d="M9 18V5l11-2v13M9 9l11-2"></path>
            <ellipse cx="6" cy="18" rx="3" ry="2.5"></ellipse>
            <ellipse cx="17" cy="16" rx="3" ry="2.5"></ellipse>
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
            <path
              d="M40 230C50 180 65 130 120 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            ></path>
            <g fill="currentColor">
              <path d="M53 188c-35-12-37-28-37-28 31-2 40 16 37 28Zm11-30c28 7 47-8 49-20-26-3-42 4-49 20Zm13-29c-28-8-34-25-34-29 23-1 39 11 34 29Zm15-29c27 5 42-12 43-24-25 2-39 10-43 24Zm12-27c-25-6-26-23-26-27 18 0 29 9 26 27Zm10-28c21 2 30-13 30-23-18 2-27 10-30 23Z"></path>
            </g>
          </symbol>
        </defs>
      </svg>
      <svg
        className="icon-sprite"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <filter id="sample-green" colorInterpolationFilters="sRGB">
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4 0 4 0 -0.05"
              result="blueMask"
            ></feColorMatrix>
            <feColorMatrix
              in="SourceGraphic"
              type="hueRotate"
              values="-100"
              result="greenVersion"
            ></feColorMatrix>
            <feComposite
              in="greenVersion"
              in2="blueMask"
              operator="in"
              result="greenOnly"
            ></feComposite>
            <feComposite
              in="SourceGraphic"
              in2="blueMask"
              operator="out"
              result="originalRest"
            ></feComposite>
            <feComposite
              in="greenOnly"
              in2="originalRest"
              operator="arithmetic"
              k1="0"
              k2="1"
              k3="1"
              k4="0"
            ></feComposite>
          </filter>
        </defs>
      </svg>
      <aside className="desktop-hero" aria-hidden="true">
        {/* Hanya tampil di desktop; lazy = tidak diunduh di HP (tersembunyi). */}
        <img data-photo="desktopPhoto" alt="" loading="lazy" />
        <div className="desktop-hero-copy">
          <p className="desktop-hero-label">{"The Wedding Of"}</p>
          <p className="desktop-hero-names" data-bind="couple">
            {"Pipit & Alwi"}
          </p>
        </div>
      </aside>
      <div
        className="cover"
        id="cover"
        role="region"
        aria-label="Sampul undangan"
      >
        <div className="cover-content">
          <div className="cover-top">
            <div className="cover-photo">
              {/* src langsung di HTML + prioritas tinggi: foto sampul mulai diunduh sebelum
                  skrip selesai dimuat (sebelumnya menunggu skrip, ±10 dtk di sinyal lemah). */}
              <img
                data-photo="coverPhoto"
                src={wedding.coverPhoto}
                fetchPriority="high"
                alt="Foto Pipit dan Alwi pada sampul"
              />
            </div>
            <p className="cover-label">{"The Wedding Of"}</p>
            <h1 data-bind="couple">{"Pipit & Alwi"}</h1>
          </div>
          <div className="cover-greeting">
            <p className="greeting">{"Kepada Bapak/Ibu/Saudara/i"}</p>
            <p className="guest" data-guest="">
              {"Tamu Undangan"}
            </p>
            <p className="at-place">{"Di Tempat"}</p>
          </div>
          <div className="cover-open">
            <button className="btn" id="open-invitation">
              <svg className="icon">
                <use href="#i-mail"></use>
              </svg>
              {"Buka Undangan"}
            </button>
          </div>
        </div>
      </div>
      <main className="page" id="invitation" inert={true}>
        <InvitationBackground />
        <SectionHome />
        <SectionMempelai />
        <SectionAcara />
        <SectionTanggal />
        <SectionPhotobooth />
        <SectionGaleri />
        <SectionLive />
        <SectionBehindStory />
        <SectionHadiah />
        <SectionRsvp />
        <SectionPenutup />
        <InvitationFooter />
      </main>
      <div hidden aria-hidden="true">
        <div id="youtube-container"><div id="youtube-player" /></div>
      </div>
      <nav
        id="bottom-nav"
        className="bottom-nav"
        hidden={true}
        aria-label="Navigasi undangan"
      ></nav>
      <button
        className="sound-button"
        id="sound-button"
        hidden={true}
        aria-label="Putar musik"
        aria-pressed="false"
      >
        <svg className="icon" aria-hidden="true">
          <use id="sound-icon" href="#i-play-solo"></use>
        </svg>
      </button>
      <a
        className="rsvp-fab"
        id="rsvp-fab"
        href="#rsvp"
        aria-label="Konfirmasi Kehadiran"
        title="Konfirmasi Kehadiran"
        data-track="Konfirmasi Kehadiran (tombol melayang)"
        aria-hidden="true"
        tabIndex={-1}
      >
        <svg className="icon" aria-hidden="true">
          <use href="#i-mail"></use>
        </svg>
      </a>
      <audio id="music" loop={true} preload="none"></audio>
      <div id="music-help" className="music-help" hidden={true} role="status">
        <button
          type="button"
          id="music-dismiss"
          aria-label="Tutup bantuan musik"
        >
          {"×"}
        </button>
        <strong>{"Musik undangan"}</strong>
        <p id="music-help-text">
          {"Tekan Aktifkan musik untuk memulai suara."}
        </p>
        <div>
          <button type="button" id="music-retry" className="btn">
            {"Aktifkan musik"}
          </button>
          <button type="button" id="music-choose" className="btn btn-outline">
            {"Pilih MP3"}
          </button>
        </div>
      </div>
      <input
        type="file"
        id="quick-music"
        accept="audio/mpeg,audio/mp3"
        hidden={true}
        aria-label="Pilih musik MP3"
      />
      <div className="toast" id="toast" role="status" aria-live="polite"></div>
      <dialog className="booth" id="booth" aria-labelledby="booth-title">
        <div className="dialog-header">
          <h2 id="booth-title">{"Photobooth Virtual"}</h2>
          <button
            className="close-dialog"
            data-close="booth"
            aria-label="Tutup photobooth"
          >
            {"×"}
          </button>
        </div>
        <div className="booth-body">
          <p>{"Abadikan momen Anda dalam bingkai pernikahan kami."}</p>
          <div className="booth-screen">
            <video
              id="camera-video"
              playsInline={true}
              muted={true}
              hidden={true}
            ></video>
            <canvas
              id="booth-canvas"
              width="900"
              height="1200"
              hidden={true}
            ></canvas>
            <div className="camera-empty" id="camera-empty">
              <svg className="icon">
                <use href="#i-photo"></use>
              </svg>
              <span>{"Aktifkan kamera atau pilih foto dari perangkat."}</span>
            </div>
          </div>
          <div className="booth-controls">
            <button className="btn" id="camera-start">
              {"Aktifkan Kamera"}
            </button>
            <button className="btn" id="camera-capture" hidden={true}>
              {"Ambil Foto"}
            </button>
            <button className="btn btn-outline" id="camera-retake" hidden={true}>
              {"Foto Ulang"}
            </button>
            <button className="btn" id="booth-download" hidden={true}>
              {"Download Foto"}
            </button>
          </div>
          <input
            type="file"
            id="booth-upload"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Pilih foto untuk photobooth"
          />
          <select
            className="booth-filter"
            id="booth-filter"
            aria-label="Filter photobooth"
          >
            <option value="none">{"Filter Original"}</option>
            <option value="sepia(.3) saturate(.8)">{"Vintage"}</option>
            <option value="grayscale(1)">{"Black & White"}</option>
            <option value="saturate(1.15) brightness(1.08)">{"Bright"}</option>
          </select>
          <p id="booth-status" className="status-note" role="status"></p>
          <p className="booth-note">
            {
              "Foto diproses di perangkat Anda. Kamera memerlukan izin browser; jika tidak tersedia, gunakan pilihan foto."
            }
          </p>
        </div>
      </dialog>
      <dialog className="lightbox" id="lightbox" aria-label="Foto galeri">
        <button
          className="close-dialog"
          data-close="lightbox"
          aria-label="Tutup foto"
        >
          {"×"}
        </button>
        <img id="lightbox-image" alt="" loading="lazy" />
        <button
          className="lightbox-nav prev"
          id="lightbox-prev"
          aria-label="Foto sebelumnya"
        >
          {"‹"}
        </button>
        <button
          className="lightbox-nav next"
          id="lightbox-next"
          aria-label="Foto berikutnya"
        >
          {"›"}
        </button>
        <div className="photo-view-caption" id="lightbox-count" aria-live="polite"></div>
      </dialog>
      <dialog
        className="lightbox video-lightbox"
        id="video-lightbox"
        aria-label="Video prewedding"
      >
        <button
          className="close-dialog"
          data-close="video-lightbox"
          aria-label="Tutup video"
        >
          {"×"}
        </button>
        <div className="video-lightbox-frame">
          <iframe
            id="gallery-video-frame"
            title="Video Prewedding Pipit dan Alwi"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen={true}
          ></iframe>
        </div>
        <button
          className="lightbox-nav prev"
          id="video-prev"
          aria-label="Foto sebelumnya"
        >
          {"‹"}
        </button>
        <button
          className="lightbox-nav next"
          id="video-next"
          aria-label="Foto berikutnya"
        >
          {"›"}
        </button>
        <div className="photo-view-caption" id="video-count"></div>
      </dialog>
      <dialog className="editor" id="editor" aria-labelledby="editor-title">
        <div className="dialog-header">
          <h2 id="editor-title">{"Rangkai Undangan Anda"}</h2>
          <button
            className="close-dialog"
            data-close="editor"
            aria-label="Tutup pengaturan"
          >
            {"×"}
          </button>
        </div>
        <form id="editor-form">
          <div className="editor-body">
            <p className="intro-note">
              {"Ubah isi dan tambahkan foto Anda. Klik "}
              <b>{"Terapkan"}</b>
              {" untuk melihat hasil, lalu "}
              <b>{"Unduh konfigurasi"}</b>
              {
                " untuk menyimpan konfigurasi undangan. Jadwal awal adalah contoh dan dapat disesuaikan. Foto undangan telah dipersonalisasi menggunakan referensi Alwi dan Pipit."
              }
            </p>
            <fieldset>
              <legend>{"Pasangan"}</legend>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="edit-groom">{"Nama panggilan pria"}</label>
                  <input
                    id="edit-groom"
                    name="groom"
                    maxLength="24"
                    required={true}
                  />
                </div>
                <div className="field">
                  <label htmlFor="edit-bride">{"Nama panggilan wanita"}</label>
                  <input
                    id="edit-bride"
                    name="bride"
                    maxLength="24"
                    required={true}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="edit-groomFull">{"Nama lengkap pria"}</label>
                <input id="edit-groomFull" name="groomFull" maxLength="100" />
              </div>
              <div className="field">
                <label htmlFor="edit-groomParents">{"Orang tua pria"}</label>
                <input
                  id="edit-groomParents"
                  name="groomParents"
                  maxLength="160"
                />
              </div>
              <div className="field">
                <label htmlFor="edit-brideFull">{"Nama lengkap wanita"}</label>
                <input id="edit-brideFull" name="brideFull" maxLength="100" />
              </div>
              <div className="field">
                <label htmlFor="edit-brideParents">{"Orang tua wanita"}</label>
                <input
                  id="edit-brideParents"
                  name="brideParents"
                  maxLength="160"
                />
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="edit-groomInstagram">
                    {"Instagram pria (URL)"}
                  </label>
                  <input
                    type="url"
                    id="edit-groomInstagram"
                    name="groomInstagram"
                    placeholder="https://instagram.com/…"
                  />
                </div>
                <div className="field">
                  <label htmlFor="edit-brideInstagram">
                    {"Instagram wanita (URL)"}
                  </label>
                  <input
                    type="url"
                    id="edit-brideInstagram"
                    name="brideInstagram"
                    placeholder="https://instagram.com/…"
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="edit-hashtag">{"Hashtag"}</label>
                <input id="edit-hashtag" name="hashtag" maxLength="70" />
              </div>
            </fieldset>
            <fieldset>
              <legend>{"Waktu & tempat"}</legend>
              <div className="field">
                <label htmlFor="edit-date">{"Tanggal pernikahan"}</label>
                <input type="date" name="date" id="edit-date" required={true} />
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="edit-akadStart">{"Akad mulai (WIB)"}</label>
                  <input
                    type="time"
                    name="akadStart"
                    id="edit-akadStart"
                    required={true}
                  />
                </div>
                <div className="field">
                  <label htmlFor="edit-akadEnd">{"Akad selesai (WIB)"}</label>
                  <input
                    type="time"
                    name="akadEnd"
                    id="edit-akadEnd"
                    required={true}
                  />
                </div>
                <div className="field">
                  <label htmlFor="edit-receptionStart">
                    {"Resepsi mulai (WIB)"}
                  </label>
                  <input
                    type="time"
                    name="receptionStart"
                    id="edit-receptionStart"
                    required={true}
                  />
                </div>
                <div className="field">
                  <label htmlFor="edit-receptionEnd">
                    {"Resepsi selesai (WIB)"}
                  </label>
                  <input
                    type="time"
                    name="receptionEnd"
                    id="edit-receptionEnd"
                    required={true}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="edit-venue">{"Nama tempat"}</label>
                <input name="venue" id="edit-venue" maxLength="140" />
              </div>
              <div className="field">
                <label htmlFor="edit-address">{"Alamat"}</label>
                <textarea
                  name="address"
                  id="edit-address"
                  maxLength="350"
                ></textarea>
              </div>
              <div className="field">
                <label htmlFor="edit-mapUrl">{"Tautan Google Maps"}</label>
                <input
                  type="url"
                  name="mapUrl"
                  id="edit-mapUrl"
                  placeholder="https://maps.app.goo.gl/…"
                />
              </div>
              <div className="field">
                <label htmlFor="edit-liveUrl">
                  {"Tautan live streaming (opsional)"}
                </label>
                <input
                  type="url"
                  name="liveUrl"
                  id="edit-liveUrl"
                  placeholder="https://…"
                />
              </div>
            </fieldset>
            <fieldset>
              <legend>{"Cerita kami"}</legend>
              <div className="field">
                <label htmlFor="edit-storyMeet">{"Awal bertemu"}</label>
                <textarea
                  name="storyMeet"
                  id="edit-storyMeet"
                  maxLength="1200"
                ></textarea>
              </div>
              <div className="field">
                <label htmlFor="edit-storyEngaged">{"Lamaran"}</label>
                <textarea
                  name="storyEngaged"
                  id="edit-storyEngaged"
                  maxLength="1200"
                ></textarea>
              </div>
              <div className="field">
                <label htmlFor="edit-storyWedding">{"Janji selamanya"}</label>
                <textarea
                  name="storyWedding"
                  id="edit-storyWedding"
                  maxLength="1200"
                ></textarea>
              </div>
            </fieldset>
            <fieldset>
              <legend>{"Foto & musik"}</legend>
              <div className="field">
                <label htmlFor="edit-youtubeUrl">{"Tautan lagu YouTube"}</label>
                <input type="url" id="edit-youtubeUrl" name="youtubeUrl" placeholder="https://www.youtube.com/watch?v=..." />
                <p className="file-hint">{"Musik membutuhkan internet. Jika MP3 diunggah, MP3 akan digunakan sebagai musik utama."}</p>
              </div>
              <div className="field">
                <label htmlFor="upload-cover">{"Foto sampul"}</label>
                <input
                  type="file"
                  id="upload-cover"
                  accept="image/jpeg,image/png,image/webp"
                />
              </div>
              <div className="field">
                <label htmlFor="upload-hero">{"Foto utama pembuka"}</label>
                <input
                  type="file"
                  id="upload-hero"
                  accept="image/jpeg,image/png,image/webp"
                />
              </div>
              <div className="field">
                <label htmlFor="upload-bride">{"Foto mempelai wanita"}</label>
                <input
                  type="file"
                  id="upload-bride"
                  accept="image/jpeg,image/png,image/webp"
                />
                <p className="file-hint">
                  {"Gambar diperkecil otomatis dan ditanam di HTML."}
                </p>
              </div>
              <div className="field">
                <label htmlFor="upload-groom">{"Foto mempelai pria"}</label>
                <input
                  type="file"
                  id="upload-groom"
                  accept="image/jpeg,image/png,image/webp"
                />
              </div>
              <div className="field">
                <label htmlFor="upload-gallery">
                  {"Galeri (maksimal 8 foto; mengganti galeri sebelumnya)"}
                </label>
                <input
                  type="file"
                  id="upload-gallery"
                  accept="image/jpeg,image/png,image/webp"
                  multiple={true}
                />
              </div>
              <div className="field">
                <label htmlFor="upload-music">
                  {"Musik pilihan Anda (MP3, maksimal 8 MB)"}
                </label>
                <input
                  type="file"
                  id="upload-music"
                  accept="audio/mpeg,audio/mp3"
                />
                <p className="file-hint" id="music-file-note">
                  {"Musik opsional; diputar setelah undangan dibuka."}
                </p>
              </div>
              <button type="button" className="btn btn-outline" id="clear-media">
                {"Hapus foto & musik"}
              </button>
            </fieldset>
            <fieldset>
              <legend>{"Hadiah & konfirmasi"}</legend>
              <div className="field">
                <label htmlFor="edit-bank">
                  {"Nama bank (kosongkan jika belum ada)"}
                </label>
                <input name="bank" id="edit-bank" maxLength="50" />
              </div>
              <div className="field">
                <label htmlFor="edit-account">{"Nomor rekening"}</label>
                <input
                  name="account"
                  id="edit-account"
                  inputMode="numeric"
                  maxLength="40"
                />
              </div>
              <div className="field">
                <label htmlFor="edit-accountName">{"Atas nama"}</label>
                <input
                  name="accountName"
                  id="edit-accountName"
                  maxLength="100"
                />
              </div>
              <div className="field">
                <label htmlFor="edit-giftAddress">
                  {"Alamat pengiriman kado"}
                </label>
                <textarea
                  name="giftAddress"
                  id="edit-giftAddress"
                  maxLength="350"
                ></textarea>
              </div>
              <div className="field">
                <label htmlFor="edit-whatsapp">
                  {"WhatsApp penerima RSVP (contoh 6281234567890)"}
                </label>
                <input
                  type="tel"
                  name="whatsapp"
                  id="edit-whatsapp"
                  pattern="[0-9+ ()-]*"
                  maxLength="25"
                  placeholder="628…"
                />
                <p className="file-hint">
                  {
                    "Jika diisi, tamu dapat meneruskan konfirmasi melalui WhatsApp. File ini belum memakai penyimpanan RSVP bersama."
                  }
                </p>
              </div>
            </fieldset>
            <p className="micro muted">
              {"Nama tamu dapat diatur lewat tautan: "}
              <b>{"?to=Nama+Tamu"}</b>
              {
                ". Setelah diunduh, file bisa dibuka langsung atau diunggah ke hosting statis. Untuk mengubah lewat kode, cari "
              }
              <b>{"WEDDING_CONFIG"}</b>
              {"."}
            </p>
            <p id="editor-status" className="status-note" role="status"></p>
          </div>
          <div className="editor-actions">
            <button type="submit" className="btn btn-outline">
              {"Terapkan"}
            </button>
            <button type="button" className="btn" id="download-html">
              {"Unduh konfigurasi"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
