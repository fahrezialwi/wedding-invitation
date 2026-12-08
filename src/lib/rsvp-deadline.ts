// Batas waktu RSVP & ubah jawaban (dipakai di server dan di halaman undangan).
// Tanggal di wedding.json ("rsvpDeadline", format YYYY-MM-DD) berlaku sampai 23.59 WIB.
export const rsvpClosesAt = (deadline?: string | null): number | null => {
  const t = deadline ? Date.parse(`${deadline}T23:59:59.999+07:00`) : Number.NaN;
  return Number.isFinite(t) ? t : null;
};

export const isRsvpOpen = (deadline?: string | null, now = Date.now()): boolean => {
  const t = rsvpClosesAt(deadline);
  return t === null || now <= t;
};

export const rsvpDeadlineLabel = (deadline?: string | null): string => {
  const t = rsvpClosesAt(deadline);
  return t === null
    ? ""
    : new Date(t).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      });
};
