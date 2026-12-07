"use client";

import { useInvitation } from "@/components/invitation/context";
import { Icon } from "@/components/invitation/icons";
import { useReveal } from "@/components/invitation/reveal";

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
    <button className="btn" id={id} onClick={() => copy(value)}>
      {`${label} `}
      <Icon name="copy" />
    </button>
  );
}

export function Gift() {
  const { config: c } = useInvitation();
  const [reveal, ref] = useReveal();
  return (
    <section className="section gift" id="hadiah">
      <div className={`gift-shell ${reveal}`} ref={ref}>
        <h2 className="split-heading">
          <span>{"Wedding"}</span>
          <em>{"Gift"}</em>
        </h2>
        <p className="lead">
          {
            "Tanpa mengurangi rasa hormat, bagi rekan-rekan dan sahabat yang hendak memberikan tanda kasih untuk kami, dapat melalui nomor rekening atau alamat di bawah ini."
          }
        </p>
        <div id="gift-details">
          <div className="gift-box">
            {c.bank && c.account ? (
              <div id="bank-content">
                <p className="bank">{c.bank}</p>
                <p className="account">{c.account}</p>
                <p className="account-name">{c.accountName}</p>
                <CopyButton value={c.account} label="Salin Rekening" id="copy-account" />
              </div>
            ) : (
              <div id="bank-empty" className="bank-list">
                {ACCOUNTS.map(({ name, account }) => (
                  <div className="bank-item" key={account}>
                    <div className="bank-line">
                      <p className="bank">{"BCA"}</p>
                      <p className="account">{account}</p>
                    </div>
                    <p className="account-name">{name}</p>
                    <CopyButton value={account} label="Salin Rekening" />
                  </div>
                ))}
              </div>
            )}
          </div>
          {c.giftAddress && (
            <div id="gift-address-content" className="gift-address">
              <h3>{"Alamat Kirim Kado"}</h3>
              <p>{c.giftAddress}</p>
              <CopyButton value={c.giftAddress} label="Salin Alamat" id="copy-address" />
            </div>
          )}
        </div>
        <p className="lead gift-wa-note">
          {
            "Jika sudah mengirimkan tanda kasih, mohon berkenan mengonfirmasi melalui WhatsApp agar dapat kami terima dengan baik. Terima kasih."
          }
        </p>
        <a className="btn gift-wa-confirm" href={WA_GIFT} target="_blank" rel="noopener noreferrer">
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
      <section className="section closing" id="penutup">
        <div className={reveal} ref={ref}>
          <h2>{"Terima Kasih"}</h2>
          <div className="closing-names">{`${config.bride} & ${config.groom}`}</div>
          <p>
            {
              "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan untuk hadir dan memberikan doa restu."
            }
          </p>
          <p>{"Atas kehadiran dan doa restunya kami ucapkan terima kasih."}</p>
        </div>
      </section>
      <footer className="footer">
        <div className="tag">{config.hashtag}</div>
        <p className="micro">
          {"The Wedding of "}
          <span>{`${config.bride} & ${config.groom}`}</span>
          <br />
          {"Dengan cinta dan doa restu keluarga."}
        </p>
      </footer>
    </>
  );
}
