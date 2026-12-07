export function InvitationBackground() {
  return (
    <div className="photo-wall" aria-hidden="true">
      {/* Latar ini tertutup sampul saat halaman dibuka: prioritas rendah agar tidak berebut
          sinyal dengan foto sampul. */}
      <img
        className="heritage-landscape"
        src="/assets/4a327d2abb6e2d86.webp"
        alt=""
        loading="lazy"
        fetchPriority="low"
      />
    </div>
  );
}

export function SectionHome() {
  return (
    <section className="section hero" id="home" aria-label="Pembuka">
      <video
        className="opening-video"
        id="opening-video"
        muted={true}
        playsInline={true}
        preload="none"
        poster="/assets/8465d0462a709e4f.webp"
      >
        <source src="/assets/opening-olive-clean.mp4" type="video/mp4" />
      </video>
      <div className="hero-copy">
        <div className="eyebrow hero-eyebrow">{"THE WEDDING OF"}</div>
        <div className="hero-photo">
          <img data-photo="heroPhoto" alt="Foto Pipit dan Alwi" fetchPriority="low" />
        </div>
        <h2 data-bind="couple">{"Pipit & Alwi"}</h2>
        {/* <p className="tag" data-bind="hashtag">
          {"#diPInangALWI"}
        </p> */}
        <a className="scroll-hint" href="#mempelai">
          {"Gulir ke bawah"}
          <svg className="icon">
            <use href="#i-arrow"></use>
          </svg>
        </a>
      </div>
    </section>
  );
}

export function SectionMempelai() {
  return (
    <section className="section couple" id="mempelai">
      <div className="intro-card reveal" id="salam">
        <h2 className="script bismillah" lang="ar" dir="rtl">
          {"بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ"}
        </h2>
        <p>
          <strong>{"Assalamu'alaikum Warahmatullahi Wabarakatuh"}</strong>
          <br />
          <br />
          {
            "Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan kami."
          }
          <br />
          <br />
          {
            "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu."
          }
        </p>
      </div>
      <article className="profile reveal">
        <div className="profile-card">
          <div className="portrait">
            <div className="portrait-inner" id="portrait-bride"></div>
          </div>
          <h3 className="profile-name script" data-bind="brideFull">
            {"Nur Rachma Puspitasari"}
          </h3>
          <p className="profile-full">
            {"("}
            <span data-bind="bride">{"Pipit"}</span>
            {")"}
          </p>
          <p className="profile-family">
            {"Putri pertama dari"}
            <br />
            <span data-bind="brideParents">{"Bambang Riyanto Puspawijaya & Tuti Atun Khasanah"}</span>
          </p>
          <a
            className="btn"
            id="bride-instagram"
            hidden={true}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg className="icon" aria-hidden="true">
              <use href="#i-instagram"></use>
            </svg>
            <span className="instagram-handle">{"Instagram"}</span>
          </a>
          <div className="profile-flower" aria-hidden="true"></div>
        </div>
      </article>
      <div className="and-flower reveal" aria-hidden="true">
        <span className="and">{"&"}</span>
      </div>
      <article className="profile reveal">
        <div className="profile-card">
          <div className="portrait">
            <div className="portrait-inner" id="portrait-groom"></div>
          </div>
          <h3 className="profile-name script" data-bind="groomFull">
            {"Fahrezi Alwi Muhammad"}
          </h3>
          <p className="profile-full">
            {"("}
            <span data-bind="groom">{"Alwi"}</span>
            {")"}
          </p>
          <p className="profile-family">
            {"Putra pertama dari"}
            <br />
            <span data-bind="groomParents">{"Muhammad Fahmi & Nunung Nurramah"}</span>
          </p>
          <a
            className="btn"
            id="groom-instagram"
            hidden={true}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg className="icon" aria-hidden="true">
              <use href="#i-instagram"></use>
            </svg>
            <span className="instagram-handle">{"Instagram"}</span>
          </a>
          <div className="profile-flower" aria-hidden="true"></div>
        </div>
      </article>
    </section>
  );
}

export function SectionTanggal() {
  return (
    <section className="section save-date" id="tanggal">
      <div className="arch reveal">
        <h2 className="script">{"Save the Date"}</h2>
        <p className="verse-text">
          {
            "Di antara tanda-tanda (kebesaran)-Nya ialah bahwa Dia menciptakan pasangan-pasangan untukmu dari (jenis) dirimu sendiri agar kamu merasa tenteram kepadanya. Dia menjadikan di antaramu rasa cinta dan kasih sayang. Sesungguhnya pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir."
          }
        </p>
        <p className="verse-source">{"- Ar-Rum Ayat 21 -"}</p>
        <div
          className="countdown"
          role="timer"
          aria-label="Hitung mundur menuju akad"
        >
          <div className="time-unit">
            <b id="cd-days">{"00"}</b>
            <span>{"Day"}</span>
          </div>
          <div className="time-unit">
            <b id="cd-hours">{"00"}</b>
            <span>{"Hrs"}</span>
          </div>
          <div className="time-unit">
            <b id="cd-mins">{"00"}</b>
            <span>{"Min"}</span>
          </div>
          <div className="time-unit">
            <b id="cd-secs">{"00"}</b>
            <span>{"Sec"}</span>
          </div>
        </div>
        <p id="countdown-note" className="small" hidden={true}>
          {"Hari bahagia telah tiba."}
        </p>
        <button className="btn" id="calendar">
          <svg className="icon">
            <use href="#i-calendar"></use>
          </svg>
          {"Save the Date"}
        </button>
      </div>
    </section>
  );
}

export function SectionAcara() {
  return (
    <section className="section event" id="acara">
      <div className="reveal event-heading">
        <h2 className="split-heading">
          <span>{"Wedding"}</span>
          <em>{"Event"}</em>
        </h2>
        <p className="lead">
          {
            "Tanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami:"
          }
        </p>
      </div>
      <article className="event-card reveal">
        <h3 className="script">{"Akad & Resepsi"}</h3>
        <p className="event-day" data-bind="fullDate"></p>
        <p className="event-time" data-bind="eventLabel"></p>
        <div className="event-location">
          <div className="event-location-text">
            <p className="event-venue" data-bind="venue"></p>
            <p className="event-address" data-bind="address"></p>
            <a
              className="btn map-link"
              target="_blank"
              rel="noopener noreferrer"
              hidden={true}
            >
              <svg className="icon" aria-hidden="true">
                <use href="#i-pin"></use>
              </svg>
              {"Lihat Lokasi"}
            </a>
          </div>
        </div>
      </article>
    </section>
  );
}

export function SectionPhotobooth() {
  return (
    <section className="section photobooth-section" hidden={true}>
      <div className="reveal">
        <svg className="icon photo-frame-icon">
          <use href="#i-photo"></use>
        </svg>
        <h2>{"Photobooth"}</h2>
        <p>
          {
            "Jangan lupa abadikan momen bahagia bersama kami dengan menggunakan photobooth virtual yang sudah kami siapkan."
          }
        </p>
        <button className="btn" id="booth-open">
          {"Buka Photobooth"}
        </button>
      </div>
    </section>
  );
}

export function SectionLive() {
  return (
    <section className="section live" id="live">
      <div className="reveal">
        <h2>{"Live Streaming"}</h2>
        <p>{"Dan ikuti prosesi pernikahan kami melalui tautan berikut."}</p>
        <div className="live-video" id="live-video" hidden={true}>
          <iframe
            id="live-frame"
            title="Live Streaming Pernikahan"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen={true}
          ></iframe>
        </div>
        <a
          className="btn"
          id="live-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          {"◎ LIVE INSTAGRAM"}
        </a>
        <p id="live-empty" className="small" hidden={true}>
          {"Tautan siaran langsung akan ditambahkan."}
        </p>
      </div>
      <a
        className="btn live-youtube-link"
        id="live-youtube"
        target="_blank"
        rel="noopener noreferrer"
        hidden={true}
      >
        <svg className="icon" aria-hidden="true">
          <use href="#i-play"></use>
        </svg>
        {"Tonton di YouTube"}
      </a>
    </section>
  );
}

export function SectionGaleri() {
  return (
    <section className="section gallery" id="galeri">
      <div className="reveal">
        <h2>
          <span>{"Galeri"}</span>
        </h2>
      </div>
      <button
        type="button"
        className="gallery-video reveal"
        id="gallery-video"
        aria-label="Putar video prewedding"
        hidden={true}
      >
        <img id="gallery-video-thumb" alt="Video prewedding Pipit dan Alwi" loading="lazy" />
        <span className="video-play" aria-hidden="true">{"Putar Video"}</span>
      </button>
      <div className="gallery-stage reveal" hidden={true}>
        <img id="gallery-stage-image" alt="Galeri foto Pipit dan Alwi" loading="lazy" />
        <button className="prev" id="gallery-prev" aria-label="Foto sebelumnya">
          {"‹"}
        </button>
        <button className="next" id="gallery-next" aria-label="Foto berikutnya">
          {"›"}
        </button>
      </div>
      <div className="gallery-grid reveal" id="gallery-grid"></div>
      <p id="gallery-note" hidden={true}></p>
    </section>
  );
}

export function SectionHadiah() {
  return (
    <section className="section gift" id="hadiah">
      <div className="gift-shell reveal">
        <h2 className="split-heading">
          <span>{"Wedding"}</span>
          <em>{"Gift"}</em>
        </h2>
        <p className="lead">
          {
            "Tanpa mengurangi rasa hormat, bagi rekan-rekan dan sahabat yang hendak memberikan tanda kasih untuk kami, dapat melalui nomor rekening atau alamat di bawah ini."
          }
        </p>
        <button
          id="gift-toggle"
          className="gift-toggle"
          hidden={true}
          aria-expanded="true"
          aria-controls="gift-details"
        >
          {"Lihat Tanda Kasih"}
        </button>
        <div id="gift-details">
          <div className="gift-box">
            <div id="bank-content" hidden={true}>
              <p className="bank" data-bind="bank"></p>
              <p className="account" data-bind="account"></p>
              <p className="account-name" data-bind="accountName"></p>
              <button className="btn" id="copy-account">
                {"Salin Rekening "}
                <svg className="icon">
                  <use href="#i-copy"></use>
                </svg>
              </button>
            </div>
            <div id="bank-empty" className="bank-list">
              {[
                { name: "Nur Rachma Puspitasari", account: "0700270238" },
                { name: "Fahrezi Alwi Muhammad", account: "8691338401" },
              ].map(({ name, account }) => (
                <div className="bank-item" key={account}>
                  <div className="bank-line">
                    <p className="bank">{"BCA"}</p>
                    <p className="account">{account}</p>
                  </div>
                  <p className="account-name">{name}</p>
                  <button className="btn" data-copy={account}>
                    {"Salin Rekening "}
                    <svg className="icon">
                      <use href="#i-copy"></use>
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div id="gift-address-content" className="gift-address" hidden={true}>
            <h3>{"Alamat Kirim Kado"}</h3>
            <p data-bind="giftAddress"></p>
            <button className="btn" id="copy-address">
              {"Salin Alamat "}
              <svg className="icon">
                <use href="#i-copy"></use>
              </svg>
            </button>
          </div>
        </div>
        <p className="lead gift-wa-note">
          {
            "Jika sudah mengirimkan tanda kasih, mohon berkenan mengonfirmasi melalui WhatsApp agar dapat kami terima dengan baik. Terima kasih."
          }
        </p>
        <a
          className="btn gift-wa-confirm"
          href={`https://wa.me/6283144573747?text=${encodeURIComponent(
            "Assalamu'alaikum, saya ingin mengonfirmasi pengiriman wedding gift untuk Pipit & Alwi.",
          )}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg className="icon" aria-hidden="true">
            <use href="#i-chat"></use>
          </svg>
          {"Konfirmasi via WhatsApp"}
        </a>
      </div>
    </section>
  );
}

const WISH_SUGGESTIONS = [
  [
    "Sakinah, mawaddah, warahmah",
    "Selamat menempuh hidup baru! Semoga menjadi keluarga yang sakinah, mawaddah, warahmah. Aamiin 🤍",
  ],
  [
    "Barakallahu lakuma",
    "Barakallahu lakuma wa baraka 'alaikuma wa jama'a bainakuma fii khair. Selamat atas pernikahannya!",
  ],
  [
    "Langgeng sampai jannah",
    "Turut berbahagia atas pernikahan kalian. Semoga langgeng sampai jannah dan selalu dilimpahi keberkahan. Aamiin.",
  ],
];

export function SectionRsvp() {
  return (
    <section className="section rsvp" id="rsvp">
      <div className="reveal" data-reveal-group="rsvp-card">
        <span className="section-number">{"06 / DOA & KEHADIRAN"}</span>
        <h2>{"RSVP & Ucapan"}</h2>
        <p className="lead">
          {
            "Berikan harapan dan doa tulus Anda di sini. Kami sangat bersemangat untuk memulai perjalanan baru bersama."
          }
        </p>
      </div>
      <form id="rsvp-form" className="reveal" data-reveal-group="rsvp-card" noValidate={true}>
        {/* Isian jebakan untuk bot; tersembunyi dari tamu. */}
        <div className="rsvp-hp" aria-hidden="true">
          <label htmlFor="rsvp-website">{"Website"}</label>
          <input id="rsvp-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="guest-name">{"Nama lengkap *"}</label>
          <div className="clear-wrap">
            <input
              id="guest-name"
              name="name"
              required={true}
              maxLength="100"
              autoComplete="name"
              placeholder="Nama Anda"
            />
            <button type="button" className="clear-field" data-clear="guest-name" aria-label="Kosongkan nama">
              {"×"}
            </button>
          </div>
        </div>
        <div className="form-row">
          <div className="field">
            <label htmlFor="attendance">{"Konfirmasi kehadiran *"}</label>
            <select id="attendance" name="attendance" required={true} defaultValue="yes">
              <option value="yes">{"Dengan senang hati hadir"}</option>
              <option value="no">{"Maaf, belum dapat hadir"}</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="pax">{"Jumlah tamu"}</label>
            <select id="pax" name="pax">
              <option value="1">{"1 orang"}</option>
              <option value="2">{"2 orang"}</option>
              <option value="3">{"3 orang"}</option>
              <option value="4">{"4 orang"}</option>
              <option value="5">{"5 orang"}</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="wish-message">{"Doa & ucapan *"}</label>
          <div className="clear-wrap">
            <textarea
              id="wish-message"
              name="message"
              maxLength="500"
              required={true}
              placeholder="Tuliskan doa dan harapan Anda…"
            ></textarea>
            <button type="button" className="clear-field" data-clear="wish-message" aria-label="Kosongkan ucapan">
              {"×"}
            </button>
          </div>
          <div className="char-count">
            <span id="message-count">{"0"}</span>
            {"/500"}
          </div>
          {/* Pilihan ucapan: sekali ketuk langsung mengisi kolom di atas. */}
          <div className="wish-suggestions">
            <p className="wish-suggestions-label">{"Atau pilih ucapan lain:"}</p>
            {WISH_SUGGESTIONS.map(([label, text]) => (
              <button key={label} type="button" className="wish-chip" data-wish={text}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <button className="btn submit" id="rsvp-submit" type="submit">
          <svg className="icon">
            <use href="#i-mail"></use>
          </svg>
          <span id="submit-label">{"Kirim"}</span>
        </button>
        <a
          className="btn btn-outline"
          id="whatsapp-confirm"
          target="_blank"
          rel="noopener noreferrer"
          hidden={true}
          style={{ width: "100%", marginTop: "15px" }}
        >
          {"Kirim Konfirmasi via WhatsApp ↗"}
        </a>
        <p
          id="rsvp-status"
          className="status-note"
          role="status"
          style={{ textAlign: "center", marginTop: "14px" }}
        ></p>
      {/* Muncul setelah tamu mengonfirmasi hadir: simpan tanggal & buka lokasi. */}
      <div className="rsvp-next" id="rsvp-next" hidden={true}>
        <p className="rsvp-next-title">{"Sampai jumpa di hari bahagia kami!"}</p>
        <div className="rsvp-next-actions">
          <button
            type="button"
            className="btn btn-outline"
            id="rsvp-calendar"
            data-track="Simpan ke Kalender (setelah RSVP)"
          >
            <svg className="icon" aria-hidden="true">
              <use href="#i-calendar"></use>
            </svg>
            {"Simpan ke Kalender"}
          </button>
          <a
            className="btn btn-outline map-link"
            id="rsvp-map"
            target="_blank"
            rel="noopener noreferrer"
            data-track="Lihat Lokasi (setelah RSVP)"
            hidden={true}
          >
            <svg className="icon" aria-hidden="true">
              <use href="#i-pin"></use>
            </svg>
            {"Lihat Lokasi"}
          </a>
        </div>
      </div>
      </form>
      <div className="wishes reveal">
        <div className="wishes-head">
          <h3>{"Doa yang terangkai"}</h3>
        </div>
        <div id="wishes-list"></div>
      </div>
    </section>
  );
}

const BEHIND_STORY = [
  "Setiap perjalanan memiliki ceritanya sendiri, begitu pula dengan kita. Ada doa yang diam-diam kita panjatkan, harapan yang kita simpan, dan masa depan yang perlahan kita impikan bersama.",
  "Hingga akhirnya, Allah mempertemukan langkah kita pada satu tujuan. Hari ini, dengan penuh syukur, kita memutuskan untuk melangkah lebih jauh, mengikat dua hati dalam satu janji.",
  "Semoga perjalanan ini menjadi awal dari kisah panjang yang dipenuhi cinta, kesabaran, dan kebahagiaan. Bukan hanya untuk hari ini, tetapi untuk selamanya.",
];

export function SectionBehindStory() {
  return (
    <section className="section save-date behind-story" id="behind-story">
      <div className="arch reveal">
        <h2 className="script">{"Our Story"}</h2>
        {BEHIND_STORY.map((text) => (
          <p className="verse-text" key={text}>
            {text}
          </p>
        ))}
      </div>
    </section>
  );
}

export function SectionPenutup() {
  return (
    <section className="section closing" id="penutup">
      <div className="reveal">
        <h2>{"Terima Kasih"}</h2>
        <div className="closing-names" data-bind="couple">
          {"Pipit & Alwi"}
        </div>
        <p>
          {
            "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan untuk hadir dan memberikan doa restu."
          }
        </p>
        <p>{"Atas kehadiran dan doa restunya kami ucapkan terima kasih."}</p>
        {/* <div className="tag" data-bind="hashtag">
          {"#diPInangALWI"}
        </div> */}
      </div>
    </section>
  );
}

export function InvitationFooter() {
  return (
    <footer className="footer">
      {/* <img
        className="footer-monogram"
        src="/assets/ap-monogram.png"
        alt="Monogram Pipit dan Alwi"
        width="536"
        height="466"
      /> */}
      <div className="tag" data-bind="hashtag">
        {"#diPInangALWI"}
      </div>
      <p className="micro">
        {"The Wedding of "}
        <span data-bind="couple">{"Pipit & Alwi"}</span>
        <br />
        {"Dengan cinta dan doa restu keluarga."}
      </p>
    </footer>
  );
}
