"use client";

import { type FormEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useInvitation } from "@/components/invitation/context";
import { MapLink, useSaveCalendar } from "@/components/invitation/event";
import { Icon } from "@/components/invitation/icons";
import { useReveal } from "@/components/invitation/reveal";
import { wishDate } from "@/lib/invitation/format";
import { isRsvpOpen, rsvpDeadlineLabel } from "@/lib/rsvp-deadline";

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
] as const;
const SUGGESTION_TEXTS: readonly string[] = WISH_SUGGESTIONS.map(([, text]) => text);

type Attendance = "yes" | "no";
type Wish = { name: string; message: string; attendance?: string; created_at: string };
type Saved = { id: string | number; token: string; name: string; attendance: Attendance; pax: number; message: string };

// Ubah jawaban: setelah mengirim, browser menyimpan kunci rahasia dari server. Selama kunci itu
// ada, kiriman berikutnya dari browser ini mengubah jawaban lama (bukan menambah baru).
const RSVP_KEY = "rsvp-mine";

function readSaved(): Saved | null {
  try {
    // Sempat disimpan per nama link ("rsvp-mine:<nama>"); pindahkan kembali ke simpanan per device.
    if (!localStorage.getItem(RSVP_KEY)) {
      const old = Object.keys(localStorage).find((k) => k.startsWith(`${RSVP_KEY}:`));
      if (old) localStorage.setItem(RSVP_KEY, localStorage.getItem(old)!);
    }
    Object.keys(localStorage)
      .filter((k) => k.startsWith(`${RSVP_KEY}:`))
      .forEach((k) => localStorage.removeItem(k));
    const s = JSON.parse(localStorage.getItem(RSVP_KEY) || "null");
    return s && s.id && s.token ? s : null;
  } catch {
    return null;
  }
}

function writeSaved(s: Saved) {
  try {
    localStorage.setItem(RSVP_KEY, JSON.stringify(s));
  } catch {}
}

// RSVP tanpa ucapan tetap ditampilkan (dengan keterangan hadir/berhalangan).
const validWish = (x: unknown): x is Wish =>
  !!x && typeof (x as Wish).name === "string" && !!(x as Wish).name.trim() && typeof (x as Wish).message === "string";

// Ucapan tamu dari database lewat /api/rsvp, bertahap: 20 pertama, lalu 20 berikutnya
// setiap kali daftar digulir mendekati bawah.
const WISHES_PAGE = 20;
async function fetchWishes(before?: string): Promise<{ wishes: Wish[]; hasMore: boolean }> {
  const q = new URLSearchParams({ limit: String(WISHES_PAGE) });
  if (before) q.set("before", before);
  const res = await fetch("/api/rsvp?" + q, { cache: "no-store" });
  if (!res.ok) throw new Error(String(res.status));
  const data = await res.json();
  return { wishes: Array.isArray(data.wishes) ? data.wishes.filter(validWish) : [], hasMore: !!data.hasMore };
}

function useWishes() {
  const [wishes, setWishes] = useState<Wish[] | null>(null);
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    fetchWishes()
      .then((d) => {
        setWishes(d.wishes);
        setHasMore(d.hasMore);
      })
      .catch(() => setError(true));
  }, []);

  const loadMore = useCallback(async () => {
    if (busy.current || !hasMore || !wishes?.length) return;
    busy.current = true;
    setLoading(true);
    try {
      const d = await fetchWishes(wishes[wishes.length - 1].created_at);
      setWishes((w) => [...(w || []), ...d.wishes]);
      setHasMore(d.hasMore && d.wishes.length > 0);
    } catch {
      // Gagal sementara: coba lagi saat daftar digulir berikutnya.
    }
    busy.current = false;
    setLoading(false);
  }, [hasMore, wishes]);

  // Jawaban baru di paling atas; jawaban yang diubah diganti di tempatnya (tidak dobel).
  const upsert = (wish: Wish, updated: boolean) =>
    setWishes((list) => {
      const all = list || [];
      const i = updated ? all.findIndex((w) => w.created_at === wish.created_at) : -1;
      return i >= 0 ? all.map((w, j) => (j === i ? wish : w)) : [wish, ...all];
    });

  return { wishes, error, hasMore, loading, loadMore, upsert };
}

function WishList({ data }: { data: ReturnType<typeof useWishes> }) {
  const { wishes, error, hasMore, loading, loadMore } = data;
  const list = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState(false);

  // Efek pudar di bawah daftar hanya saat masih ada ucapan di bawahnya; muat lanjutan bila
  // sudah dekat dasar (atau daftar belum cukup panjang untuk digulir).
  const check = useCallback(() => {
    const l = list.current;
    if (!l) return;
    const below = l.scrollHeight - l.scrollTop - l.clientHeight;
    setFade(below > 4);
    if (below < 160) loadMore();
  }, [loadMore]);
  useEffect(() => {
    const id = requestAnimationFrame(check);
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", check);
    };
  }, [check, wishes]);

  return (
    <div id="wishes-list" className={fade ? "has-more" : undefined} ref={list} onScroll={check}>
      {wishes?.length ? (
        <>
          {wishes.map((w) => (
            <article className="wish" key={w.created_at + w.name}>
              <h4>{w.name.slice(0, 100)}</h4>
              {w.message.trim() ? (
                <p>{w.message.slice(0, 500)}</p>
              ) : (
                <p className="wish-attendance">
                  {w.attendance === "yes" ? "Akan hadir" : w.attendance === "no" ? "Berhalangan hadir" : "Telah mengonfirmasi"}
                </p>
              )}
              <div className="micro">{wishDate(w.created_at)}</div>
            </article>
          ))}
          {hasMore && <p className="wishes-loader micro">{loading ? "Memuat ucapan…" : "Gulir untuk ucapan lainnya"}</p>}
        </>
      ) : (
        <p className="empty-wishes">
          {wishes
            ? "Jadilah yang pertama merangkai doa untuk kami."
            : error
              ? "Ucapan belum dapat dimuat. Muat ulang halaman untuk mencoba lagi."
              : "Memuat ucapan…"}
        </p>
      )}
    </div>
  );
}

type Field = "guest-name" | "wish-message";

// Kolom dengan tombol × untuk mengosongkan (tampil hanya bila berisi, lewat CSS) dan
// peringatan sendiri di bawahnya saat Kirim ditekan dengan kolom kosong.
function ClearWrap({ id, warn, label, onClear, children }: { id: Field; warn?: string; label: string; onClear: () => void; children: ReactNode }) {
  return (
    <div className="clear-wrap">
      {children}
      <button type="button" className="clear-field" aria-label={label} onClick={onClear}>
        {"×"}
      </button>
      {warn && (
        <p className="field-warn" id={`${id}-warn`} role="alert">
          {warn}
        </p>
      )}
    </div>
  );
}

export function Rsvp() {
  const { config, guest, toast } = useInvitation();
  const [headReveal, cardRef] = useReveal();
  const [wishesReveal, wishesRef] = useReveal();
  const wishData = useWishes();
  const saveCalendar = useSaveCalendar();

  const [open, setOpen] = useState(true);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [name, setName] = useState("");
  const [attendance, setAttendance] = useState<Attendance>("yes");
  const [pax, setPax] = useState("1");
  const [message, setMessage] = useState("");
  const [warn, setWarn] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const refs = { "guest-name": nameRef, "wish-message": messageRef };

  // Isian awal (di browser): jawaban tersimpan, atau nama dari link + ucapan bawaan pertama.
  useEffect(() => {
    const s = readSaved();
    setSaved(s);
    setOpen(isRsvpOpen(config.rsvpDeadline));
    if (!s) {
      if (guest.invitedTo) setName(guest.invitedTo);
      setMessage(SUGGESTION_TEXTS[0]);
    }
  }, [config.rsvpDeadline, guest.invitedTo]);

  const focusField = (f: Field) => refs[f].current?.focus();
  const showWarn = (f: Field, text: string) => {
    setWarn((w) => ({ ...w, [f]: text }));
    requestAnimationFrame(() => focusField(f));
  };
  const clearWarn = (f: Field) => setWarn((w) => (w[f] ? { ...w, [f]: undefined } : w));
  const fieldProps = (f: Field) =>
    warn[f] ? { "aria-invalid": true as const, "aria-describedby": `${f}-warn` } : {};

  const editAnswer = () => {
    if (!saved) return;
    setName(saved.name);
    setAttendance(saved.attendance);
    if (saved.attendance === "yes") setPax(String(saved.pax || 1));
    setMessage(saved.message || "");
    setStatus("Ubah jawaban Anda, lalu tekan Simpan perubahan.");
    requestAnimationFrame(() => messageRef.current?.focus());
  };

  // Contoh ucapan: isi kolom kosong (atau ganti contoh lain); tulisan tamu sendiri ditambah di belakang.
  const pickSuggestion = (text: string) => {
    const now = message.trim();
    setMessage((!now || SUGGESTION_TEXTS.includes(now) ? text : `${now} ${text}`).slice(0, 500));
    clearWarn("wish-message");
    messageRef.current?.focus();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!isRsvpOpen(config.rsvpDeadline)) return setOpen(false);
    const trimmed = name.trim();
    if (!trimmed) return showWarn("guest-name", "Silakan isi nama Anda.");
    if (!message.trim()) return showWarn("wish-message", "Silakan tuliskan doa & ucapan Anda.");
    const record = {
      name: trimmed,
      attendance,
      pax: attendance === "yes" ? Number(pax) : 0,
      message: message.trim(),
      isNasution: guest.nasution,
      // Nama penerima undangan dari link (?kepada= / ?to=), kosong bila tidak ada.
      invitedTo: guest.invitedTo,
      website: honeypot.current?.value || "",
      ...(saved ? { editId: saved.id, editToken: saved.token } : {}),
    };
    setSending(true);
    try {
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Konfirmasi gagal dikirim. Silakan coba lagi.");
      if (validWish(data.wish)) wishData.upsert(data.wish, !!data.updated);
      if (data.editId && data.editToken) {
        const next: Saved = {
          id: data.editId,
          token: data.editToken,
          name: record.name,
          attendance: record.attendance,
          pax: record.pax,
          message: record.message,
        };
        writeSaved(next);
        setSaved(next);
      }
      setMessage("");
      setStatus(data.updated ? "Jawaban Anda sudah diperbarui. Terima kasih." : "Terima kasih, konfirmasi Anda sudah kami terima.");
      toast(data.updated ? "Jawaban Anda sudah diperbarui." : "Terima kasih. Konfirmasi Anda sudah terkirim.");
    } catch (err) {
      setStatus((err as Error).message);
      toast((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const going = saved?.attendance === "yes";
  return (
    <section className="section rsvp" id="rsvp">
      <div className={headReveal} ref={cardRef}>
        <span className="section-number">{"06 / DOA & KEHADIRAN"}</span>
        <h2>{"RSVP & Ucapan"}</h2>
        <p className="lead">
          {"Berikan harapan dan doa tulus Anda di sini. Kami sangat bersemangat untuk memulai perjalanan baru bersama."}
        </p>
      </div>
      <form
        id="rsvp-form"
        className={headReveal}
        noValidate
        ref={cardRef}
        onSubmit={submit}
        style={open ? undefined : { display: "none" }}
      >
        {/* Isian jebakan untuk bot; tersembunyi dari tamu. */}
        <div className="rsvp-hp" aria-hidden="true">
          <label htmlFor="rsvp-website">{"Website"}</label>
          <input id="rsvp-website" name="website" tabIndex={-1} autoComplete="off" ref={honeypot} />
        </div>
        <div className="field">
          <label htmlFor="guest-name">{"Nama lengkap *"}</label>
          <ClearWrap
            id="guest-name"
            warn={warn["guest-name"]}
            label="Kosongkan nama"
            onClear={() => {
              setName("");
              clearWarn("guest-name");
              focusField("guest-name");
            }}
          >
            <input
              id="guest-name"
              name="name"
              required
              maxLength={100}
              autoComplete="name"
              placeholder="Nama Anda"
              ref={nameRef}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearWarn("guest-name");
              }}
              {...fieldProps("guest-name")}
            />
          </ClearWrap>
        </div>
        <div className="form-row">
          <div className="field">
            <label htmlFor="attendance">{"Konfirmasi kehadiran *"}</label>
            <select
              id="attendance"
              name="attendance"
              required
              value={attendance}
              onChange={(e) => setAttendance(e.target.value as Attendance)}
            >
              <option value="yes">{"Dengan senang hati hadir"}</option>
              <option value="no">{"Maaf, belum dapat hadir"}</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="pax">{"Jumlah tamu"}</label>
            <select
              id="pax"
              name="pax"
              value={pax}
              disabled={attendance !== "yes"}
              required={attendance === "yes"}
              onChange={(e) => setPax(e.target.value)}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{`${n} orang`}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="wish-message">{"Doa & ucapan *"}</label>
          <ClearWrap
            id="wish-message"
            warn={warn["wish-message"]}
            label="Kosongkan ucapan"
            onClear={() => {
              setMessage("");
              clearWarn("wish-message");
              focusField("wish-message");
            }}
          >
            <textarea
              id="wish-message"
              name="message"
              maxLength={500}
              required
              placeholder="Tuliskan doa dan harapan Anda…"
              ref={messageRef}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                clearWarn("wish-message");
              }}
              {...fieldProps("wish-message")}
            ></textarea>
          </ClearWrap>
          <div className="char-count">
            <span id="message-count">{message.length}</span>
            {"/500"}
          </div>
          {/* Pilihan ucapan: sekali ketuk langsung mengisi kolom di atas. */}
          <div className="wish-suggestions">
            <p className="wish-suggestions-label">{"Atau pilih ucapan lain:"}</p>
            {WISH_SUGGESTIONS.map(([label, text]) => (
              <button key={label} type="button" className="wish-chip" onClick={() => pickSuggestion(text)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {saved?.name && (
          <p id="rsvp-edit" className="rsvp-edit small">
            <span>{`Anda sudah mengisi konfirmasi atas nama ${saved.name}.`}</span>{" "}
            <button type="button" id="rsvp-edit-button" className="rsvp-edit-button" onClick={editAnswer}>
              {"Ubah jawaban"}
            </button>
          </p>
        )}
        <button className="btn submit" id="rsvp-submit" type="submit" disabled={sending}>
          <Icon name="mail" />
          <span id="submit-label">{sending ? "Mengirim…" : saved ? "Simpan perubahan" : "Kirim"}</span>
        </button>
        <p id="rsvp-status" className="status-note" role="status" style={{ textAlign: "center", marginTop: "14px" }}>
          {status}
        </p>
        {/* Setelah tamu mengonfirmasi hadir (dari browser ini): simpan tanggal & buka lokasi. */}
        <div className="rsvp-next" id="rsvp-next" hidden={!going}>
          <p className="rsvp-next-title">{"Sampai jumpa di hari bahagia kami!"}</p>
          <div className="rsvp-next-actions">
            <button
              type="button"
              className="btn btn-outline"
              id="rsvp-calendar"
              data-track="Simpan ke Kalender (setelah RSVP)"
              onClick={saveCalendar}
            >
              <Icon name="calendar" hidden />
              {"Simpan ke Kalender"}
            </button>
            <MapLink className="btn btn-outline map-link" id="rsvp-map" data-track="Lihat Lokasi (setelah RSVP)" />
          </div>
        </div>
      </form>
      {/* Setelah batas RSVP form ditutup; daftar ucapan tetap tampil. Server juga menolak kiriman. */}
      {!open && (
        <p id="rsvp-closed" className="rsvp-closed">
          {`Konfirmasi kehadiran sudah ditutup pada ${rsvpDeadlineLabel(config.rsvpDeadline)}. Terima kasih atas doa dan ucapan yang telah diberikan.`}
        </p>
      )}
      <div className={`wishes ${wishesReveal}`} ref={wishesRef}>
        <div className="wishes-head">
          <h3>{"Doa yang terangkai"}</h3>
        </div>
        <WishList data={wishData} />
      </div>
    </section>
  );
}
