"use client";

import { type FormEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useInvitation } from "@/components/invitation/context";
import { MapLink, useSaveCalendar } from "@/components/invitation/event";
import { Icon } from "@/components/invitation/icons";
import { useReveal } from "@/components/invitation/reveal";
import { button } from "@/components/invitation/ui";
import { cn } from "@/lib/cn";
import { wishDate } from "@/lib/invitation/format";
import { isRsvpOpen, rsvpDeadlineLabel } from "@/lib/rsvp-deadline";
import { useClientValue } from "@/lib/use-client-value";

// Contoh ucapan: satu tombol di bawah kolom; tiap ketukan mengisi contoh berikutnya (berputar).
const WISH_SUGGESTIONS = [
  "Selamat menempuh hidup baru. Semoga menjadi keluarga yang sakinah, mawaddah, warahmah. Aamiin.",
  "Barakallahu lakuma wa baraka 'alaikuma wa jama'a bainakuma fii khair. Selamat atas pernikahannya!",
  "Turut berbahagia atas pernikahan kalian. Semoga langgeng sampai jannah dan selalu dilimpahi keberkahan. Aamiin.",
  "Selamat berbahagia! Semoga cinta kalian senantiasa tumbuh, dan rumah tangga kalian dipenuhi kebahagiaan, ketenangan, dan keberkahan. Aamiin.",
  "Semoga Allah menyatukan kalian dalam kebaikan, menjadikan pernikahan ini ladang ibadah, dan mengaruniakan keturunan yang saleh dan salehah. Aamiin.",
];

// Contoh mana yang sedang ada di akhir kolom (-1 bila tidak ada).
const suggestionIndex = (message: string) => {
  const now = message.trimEnd();
  return WISH_SUGGESTIONS.findIndex((t) => now === t || now.endsWith(` ${t}`));
};

// Kartu RSVP: krem dengan garis emas di kiri (kepala, formulir, dan daftar ucapan).
const card = (border: string) => cn("border border-solid", border, "border-l-[3px] border-l-[#ac9b63] bg-(--modern-card)");
// Kolom isian (input, select, textarea).
const control =
  "rounded-[8px] border border-solid border-[#dce5d4] bg-[#f8faf3] p-2.5 min-h-[43px] font-body text-[12px] text-[#304c35] aria-invalid:border-[#b5654a]";
// <select>: panah bawah dari gaya dasar, sedikit lebih ke dalam.
const selectControl = cn(control, "bg-position-[right_10px_center] pr-7");
const labelText = "font-body text-[11px] font-medium tracking-normal text-[#5f7459]";
const field = "mb-4";
// Tombol ringan krem bergaris emas: contoh ucapan, simpan ke kalender, lihat lokasi.
const softButton =
  "inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-solid border-[#c9c1a2] bg-[#fffdf4] px-[11px] py-1.5 font-body text-[11px] leading-[1.3] text-[#304c35] no-underline hover:border-[#304c35] [&_svg]:size-[13px] [&_svg]:shrink-0";

type Attendance = "yes" | "no";
type Wish = { name: string; message: string; attendance?: string; created_at: string };
type Saved = { id: string | number; token: string; name: string; attendance: Attendance; pax: number; message: string };

// Ubah jawaban: setelah mengirim, browser menyimpan kunci rahasia dari server. Selama kunci itu
// ada, kiriman berikutnya dari browser ini mengubah jawaban lama (bukan menambah baru).
const RSVP_KEY = "rsvp-mine";

function readSavedRaw(): string | null {
  try {
    // Sempat disimpan per nama link ("rsvp-mine:<nama>"); pindahkan kembali ke simpanan per device.
    if (!localStorage.getItem(RSVP_KEY)) {
      const old = Object.keys(localStorage).find((k) => k.startsWith(`${RSVP_KEY}:`));
      if (old) localStorage.setItem(RSVP_KEY, localStorage.getItem(old)!);
    }
    Object.keys(localStorage)
      .filter((k) => k.startsWith(`${RSVP_KEY}:`))
      .forEach((k) => localStorage.removeItem(k));
    return localStorage.getItem(RSVP_KEY);
  } catch {
    return null;
  }
}

// Jawaban tersimpan dibaca sekali saat halaman dimuat; jawaban baru disimpan lewat state.
let savedAtLoad: string | null | undefined;
const readSavedAtLoad = () => (savedAtLoad === undefined ? (savedAtLoad = readSavedRaw()) : savedAtLoad);

function parseSaved(raw: string | null): Saved | null {
  try {
    const s = JSON.parse(raw || "null");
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

const wishText = "m-0 mb-2 font-body text-[12px] leading-[1.8] whitespace-pre-wrap wrap-anywhere";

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
    <div
      id="wishes-list"
      className={cn(
        "max-h-[420px] overflow-y-auto overscroll-contain pr-1 [scrollbar-color:#53614259_transparent] [scrollbar-width:thin]",
        "[&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-[4px] [&::-webkit-scrollbar-thumb]:bg-[#53614259]",
        // Pudar di bawah selama masih ada ucapan di bawahnya.
        fade && "[mask-image:linear-gradient(180deg,#000_calc(100%-48px),transparent)]",
      )}
      ref={list}
      onScroll={check}
    >
      {wishes?.length ? (
        <>
          {wishes.map((w) => (
            <article className="border-0 border-b border-solid border-[#dce5d4] py-[15px]" key={w.created_at + w.name}>
              <h4 className="m-0 mb-[5px] font-body text-[12px] font-semibold wrap-anywhere">{w.name.slice(0, 100)}</h4>
              {w.message.trim() ? (
                <p className={wishText}>{w.message.slice(0, 500)}</p>
              ) : (
                <p className={cn(wishText, "italic opacity-85")}>
                  {w.attendance === "yes" ? "Akan hadir" : w.attendance === "no" ? "Berhalangan hadir" : "Telah mengonfirmasi"}
                </p>
              )}
              <div className="font-body text-[9px] leading-[1.6] tracking-[.2px] text-[#73816b]">{wishDate(w.created_at)}</div>
            </article>
          ))}
          {hasMore && (
            <p className="m-0 px-0 pt-3.5 pb-1.5 text-center font-body text-[10px] leading-[1.6] tracking-[.2px] opacity-65">
              {loading ? "Memuat ucapan…" : "Gulir untuk ucapan lainnya"}
            </p>
          )}
        </>
      ) : (
        <p className="px-[5px] py-4 text-center font-body text-[11px] leading-[1.8] text-[#73816b]">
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
// Kolomnya memakai class "peer" agar tombol × tersembunyi selama placeholder tampil (kolom kosong).
function ClearWrap({
  id,
  warn,
  label,
  multiline,
  onClear,
  children,
}: {
  id: Field;
  warn?: string;
  label: string;
  multiline?: boolean;
  onClear: () => void;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      {children}
      <button
        type="button"
        className={cn(
          "absolute right-2 grid size-[26px] cursor-pointer place-items-center border-0 bg-transparent p-0 text-[20px] leading-none text-[#304c35] opacity-60 peer-placeholder-shown:hidden hover:opacity-100",
          multiline ? "top-2" : "top-1/2 -translate-y-1/2",
        )}
        aria-label={label}
        onClick={onClear}
      >
        {"×"}
      </button>
      {warn && (
        <p
          className="absolute top-[calc(100%+6px)] left-0 z-[5] m-0 animate-[fieldWarnIn_.2s_ease-out] rounded-[8px] bg-[#304c35] px-3 py-[7px] font-body text-[11px] leading-[1.4] text-white shadow-[0_6px_18px_#283a2533] before:absolute before:-top-[5px] before:left-[18px] before:size-2.5 before:rotate-45 before:bg-inherit before:content-['']"
          id={`${id}-warn`}
          role="alert"
        >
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

  // Isian awal (di browser): jawaban tersimpan, atau nama dari link.
  const rsvpOpen = useClientValue(() => isRsvpOpen(config.rsvpDeadline), true);
  const [closed, setClosed] = useState(false);
  const open = rsvpOpen && !closed;
  const storedRaw = useClientValue(readSavedAtLoad, null);
  const stored = useMemo(() => parseSaved(storedRaw), [storedRaw]);
  const [savedNow, setSaved] = useState<Saved | null>(null);
  const saved = savedNow ?? stored;
  const [nameInput, setName] = useState<string | null>(null);
  const name = nameInput ?? (stored ? "" : guest.invitedTo);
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

  // Contoh ucapan berikutnya: mengganti contoh yang sedang terisi; tulisan tamu sendiri tetap
  // dan contohnya ditambah di belakang.
  const shownSuggestion = suggestionIndex(message);
  const nextSuggestion = () => {
    const now = message.trimEnd();
    const i = suggestionIndex(now);
    const base = i < 0 ? now : now.slice(0, now.length - WISH_SUGGESTIONS[i].length).trimEnd();
    const text = WISH_SUGGESTIONS[(i + 1) % WISH_SUGGESTIONS.length];
    setMessage((base ? `${base} ${text}` : text).slice(0, 500));
    clearWarn("wish-message");
    messageRef.current?.focus();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!isRsvpOpen(config.rsvpDeadline)) return setClosed(true);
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
    <section className="section bg-none px-(--card-gutter) pt-[35px] pb-[45px] text-[#304c35]" id="rsvp">
      <div
        className={cn(
          headReveal,
          card("border-(--modern-border)"),
          "relative z-[2] rounded-[6px_35px_0_0] border-b-0 px-(--card-padding) pt-7 pb-[22px] text-center",
        )}
        ref={cardRef}
      >
        <h2 className="mb-[15px] font-heading text-[37px] leading-[1.2] font-normal tracking-[-1px] normal-case">{"RSVP & Ucapan"}</h2>
        <p className="mx-auto mt-0 mb-0 max-w-none font-body text-[11px] leading-[1.8] text-[#6b7b62]">
          {"Berikan harapan dan doa tulus Anda di sini. Kami sangat bersemangat untuk memulai perjalanan baru bersama."}
        </p>
      </div>
      <form
        id="rsvp-form"
        className={cn(
          headReveal,
          card("border-(--modern-border)"),
          "relative m-0 -mt-px rounded-[0_0_6px_35px] border-t-0 px-(--card-padding) py-[26px] text-left shadow-(--modern-shadow)",
        )}
        noValidate
        ref={cardRef}
        onSubmit={submit}
        style={open ? undefined : { display: "none" }}
      >
        {/* Isian jebakan untuk bot; tersembunyi dari tamu. */}
        <div className="absolute -left-[9999px] size-px overflow-hidden" aria-hidden="true">
          <label className={labelText} htmlFor="rsvp-website">
            {"Website"}
          </label>
          <input className={control} id="rsvp-website" name="website" tabIndex={-1} autoComplete="off" ref={honeypot} />
        </div>
        <div className={field}>
          <label className={labelText} htmlFor="guest-name">{"Nama lengkap *"}</label>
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
              className={cn(control, "peer pr-[42px]")}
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
        <div className="grid grid-cols-[1fr_98px] gap-2">
          <div className={field}>
            <label className={labelText} htmlFor="attendance">{"Konfirmasi kehadiran *"}</label>
            <select
              className={selectControl}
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
          <div className={field}>
            <label className={labelText} htmlFor="pax">{"Jumlah tamu"}</label>
            <select
              className={selectControl}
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
        <div className={field}>
          <label className={labelText} htmlFor="wish-message">{"Doa & ucapan *"}</label>
          <ClearWrap
            id="wish-message"
            warn={warn["wish-message"]}
            label="Kosongkan ucapan"
            multiline
            onClear={() => {
              setMessage("");
              clearWarn("wish-message");
              focusField("wish-message");
            }}
          >
            <textarea
              className={cn(control, "peer min-h-24 pr-[42px]")}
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
          {/* Tombol contoh ucapan (kiri) & penghitung huruf (kanan) dalam satu baris. */}
          <div className="mt-3 flex items-start justify-between gap-3">
            <button
              type="button"
              id="wish-suggest"
              className={softButton}
              onClick={nextSuggestion}>
              {shownSuggestion < 0
                ? "Isi contoh ucapan"
                : `Ganti contoh ucapan (${shownSuggestion + 1}/${WISH_SUGGESTIONS.length})`}
            </button>
            <div className="mt-0.5 shrink-0 font-body text-[9px] text-[#73816b]">
              <span id="message-count">{message.length}</span>
              {"/500"}
            </div>
          </div>
        </div>
        {saved?.name && (
          <p id="rsvp-edit" className="mx-0 mt-1 mb-3 text-center font-body text-[11px] leading-[1.6] text-[#4f6448]">
            <span>{`Anda sudah mengisi konfirmasi atas nama ${saved.name}.`}</span>{" "}
            <button
              type="button"
              id="rsvp-edit-button"
              className="cursor-pointer border-0 bg-transparent p-0 font-[inherit] text-[length:inherit] leading-[inherit] font-bold text-inherit underline underline-offset-[3px]"
              onClick={editAnswer}
            >
              {"Ubah jawaban"}
            </button>
          </p>
        )}
        <button className={button("solid", "mt-[3px] min-h-[43px] w-full p-[11px] text-[11px]")} id="rsvp-submit" type="submit" disabled={sending}>
          <Icon name="mail" />
          <span id="submit-label">{sending ? "Mengirim…" : saved ? "Simpan perubahan" : "Kirim"}</span>
        </button>
        <p id="rsvp-status" className="mt-3.5 text-center font-body text-[9px] leading-[1.8]" role="status">
          {status}
        </p>
        {/* Setelah tamu mengonfirmasi hadir (dari browser ini): simpan tanggal & buka lokasi. */}
        <div className="mt-[18px] text-center" id="rsvp-next" hidden={!going}>
          <p className="m-0 mb-3 font-body text-[13px] text-[#304c35]">{"Sampai jumpa di hari bahagia kami!"}</p>
          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              className={softButton}
              id="rsvp-calendar"
              data-track="Simpan ke Kalender (setelah RSVP)"
              onClick={saveCalendar}
            >
              <Icon name="calendar" hidden />
              {"Simpan ke Kalender"}
            </button>
            <MapLink className={softButton} id="rsvp-map" data-track="Lihat Lokasi (setelah RSVP)" />
          </div>
        </div>
      </form>
      {/* Setelah batas RSVP form ditutup; daftar ucapan tetap tampil. Server juga menolak kiriman. */}
      {!open && (
        <p
          id="rsvp-closed"
          className={cn(
            card("border-[#ffffffb0]"),
            "m-0 rounded-[0_0_6px_35px] border-t-0 px-[23px] py-[26px] text-center font-body text-[13px] leading-[1.7] text-[#344b36] shadow-(--modern-shadow) backdrop-blur-[12px]",
          )}
        >
          {`Konfirmasi kehadiran sudah ditutup pada ${rsvpDeadlineLabel(config.rsvpDeadline)}. Terima kasih atas doa dan ucapan yang telah diberikan.`}
        </p>
      )}
      <div
        className={cn(wishesReveal, card("border-[#ffffffb0]"), "mt-[18px] rounded-[6px_25px] px-(--card-padding) py-[23px] text-left")}
        ref={wishesRef}
      >
        <div className="mb-5 flex items-center justify-between gap-2">
          <h3 className="m-0 font-heading text-[19px] font-medium tracking-[-.5px]">{"Doa yang terangkai"}</h3>
        </div>
        <WishList data={wishData} />
      </div>
    </section>
  );
}
