// Tab RSVP & Ucapan, termasuk modal Edit RSVP.
import ConfirmButton from "@/app/admin/_components/confirm-button";
import SubmitButton from "@/app/admin/_components/submit-button";
import { deleteRsvp, updateRsvp } from "@/app/admin/actions";
import { fetchRsvp } from "@/app/admin/_lib/queries";
import { ModalButton, RouteModal } from "@/app/admin/_components/modal";
import NameCombobox, { NamesProvider } from "@/app/admin/_components/name-combobox";
import { angka, pageOf, perOf, totalOf, waktu } from "@/app/admin/_lib/format";
import { Empty, Filters, InfoTip, Pager } from "@/app/admin/_components/ui";
import s from "@/app/admin/admin.module.css";
import Select from "@/components/ui/select";

export async function TabUcapan({ sql, f, pesan, params }) {
  const page = pageOf(params, "hal");
  const editId = Number.parseInt(params.edit, 10) || 0;
  const rsvps = await fetchRsvp(sql, f, perOf(params), (page - 1) * perOf(params));
  const total = totalOf(rsvps);
  const edited = rsvps.filter((r) => r.edit_count > 0).map((r) => r.id);
  const [history, [editing], penerima] = await Promise.all([
    edited.length ? sql`SELECT * FROM rsvp_history WHERE rsvp_id = ANY(${edited}) ORDER BY edited_at DESC` : [],
    editId ? sql`SELECT * FROM rsvp WHERE id = ${editId}` : [[]],
    sql`SELECT DISTINCT ON (lower(trim(invited_to))) invited_to FROM visits
        WHERE invited_to <> '' ORDER BY lower(trim(invited_to)), created_at`,
  ]);
  const namaPenerima = penerima.map((p) => p.invited_to);
  const historyOf = (id) => history.filter((h) => String(h.rsvp_id) === String(id));
  const totalEdited = rsvps.length ? Number(rsvps[0]._edited || 0) : 0;
  return (
    <section className={s.section}>
      {pesan === "dihapus" && <p className={s.flash}>RSVP dihapus.</p>}
      {pesan === "diubah" && <p className={s.flash}>RSVP disimpan.</p>}
      {editing?.id && (
        <EditRsvp
          r={editing}
          kurang={pesan === "kurang"}
          penerima={namaPenerima}
          closeHref={`/admin?${new URLSearchParams(
            Object.entries(params).filter(([k, v]) => typeof v === "string" && k !== "edit" && k !== "pesan"),
          )}`}
        />
      )}
      <Filters tab="rsvp-ucapan" f={f} placeholder="Cari nama / penerima / isi ucapan" jenis="rsvp" rsvpStatus />
      <h2 className={s.h2}>
        <span id="tabel" />
        RSVP &amp; Ucapan ({angka(total)})
        {totalEdited > 0 && (
          <InfoTip>
            {totalEdited} RSVP pernah diubah. Tamu bisa mengubah jawabannya dari HP/browser yang sama dengan yang
            dipakai saat mengirim; isi sebelumnya tersimpan di riwayat.
          </InfoTip>
        )}
      </h2>
      <NamesProvider names={namaPenerima}>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Nama</th>
                <th>Penerima link</th>
                <th>Kehadiran</th>
                <th>Orang</th>
                <th>Ucapan</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rsvps.map((r) => (
                <tr key={r.id}>
                  <td className={s.nowrap}>
                    {waktu(r.created_at)}
                    {r.edit_count > 0 && <EditTrail r={r} items={historyOf(r.id)} />}
                  </td>
                  <td className={s.strong}>{r.name}</td>
                  <td>
                    {r.invited_to || "—"}
                    {r.is_nasution && <span className={s.badge}>kepada</span>}
                  </td>
                  <td>
                    <span className={r.attendance === "yes" ? s.yes : s.no}>
                      {r.attendance === "yes" ? "Hadir" : "Tidak hadir"}
                    </span>
                  </td>
                  <td>{r.attendance === "yes" ? r.pax : "—"}</td>
                  <td className={s.message}>{r.message || "—"}</td>
                  <td className={s.rowActions}>
                    <ModalButton label="Edit" title={`Edit RSVP dari ${r.name}`} className={s.buttonSmall}>
                      <EditForm r={r} />
                    </ModalButton>
                    <form action={deleteRsvp}>
                      <input type="hidden" name="id" value={r.id} />
                      <ConfirmButton
                        className={s.danger}
                        title={`Hapus RSVP ${r.name}`}
                        message={`Hapus RSVP dari "${r.name}"? Ucapannya juga hilang dari undangan.`}
                      >
                        Hapus
                      </ConfirmButton>
                    </form>
                  </td>
                </tr>
              ))}
              {!rsvps.length && <Empty cols={7}>Tidak ada RSVP.</Empty>}
            </tbody>
          </table>
        </div>
      </NamesProvider>
      <Pager params={params} name="hal" page={page} total={total} anchor="tabel" />
    </section>
  );
}

// Penanda "Diubah N×" + isi jawaban sebelum setiap perubahan.
export function EditTrail({ r, items }) {
  return (
    <details className={s.trail}>
      <summary>
        <span className={s.editedBadge}>Diubah {r.edit_count}×</span>
        {r.updated_at && <span className={s.muted}> {waktu(r.updated_at)}</span>}
      </summary>
      <ol>
        {items.map((h) => (
          <li key={h.id}>
            <div className={s.muted}>
              {waktu(h.edited_at)} · diubah oleh {h.edited_by === "admin" ? "admin" : "tamu"}. Sebelumnya:
            </div>
            <div>
              <b>{h.name}</b> · {h.attendance === "yes" ? `Hadir (${h.pax} orang)` : "Tidak hadir"}
            </div>
            {h.message && <div className={s.trailMsg}>“{h.message}”</div>}
          </li>
        ))}
      </ol>
    </details>
  );
}

// Dibuka lewat alamat ?edit=ID (mis. kembali dari simpan yang gagal karena nama kosong).
export function EditRsvp({ r, kurang, penerima, closeHref }) {
  return (
    <RouteModal title={`Edit RSVP dari ${r.name}`} closeHref={closeHref}>
      <EditForm r={r} kurang={kurang} penerima={penerima} />
    </RouteModal>
  );
}

export function EditForm({ r, kurang, penerima }) {
  return (
    <form action={updateRsvp} className={`${s.formCard} ${s.modalForm}`}>
      {kurang && <p className={s.muted}>Nama wajib diisi.</p>}
      <input type="hidden" name="id" value={r.id} />
      <label className={s.label}>
        Nama
        <input className={s.input} name="name" defaultValue={r.name} maxLength={100} required />
      </label>
      <label className={s.label}>
        Penerima link (nama di ?to= / ?kepada=)
        <NameCombobox
          className={s.input}
          name="invited_to"
          defaultValue={r.invited_to ?? ""}
          options={penerima}
          placeholder="Kosong bila dari link umum"
        />
        <span className={s.muted}>Isi agar RSVP ini terhitung “Sudah RSVP” di Undangan Terkirim.</span>
      </label>
      <div className={s.row}>
        <label className={s.label}>
          Kehadiran
          <Select
            className={s.input}
            name="attendance"
            defaultValue={r.attendance}
            options={[
              { value: "yes", label: "Hadir" },
              { value: "no", label: "Tidak hadir" },
            ]}
          />
        </label>
        <label className={s.label}>
          Jumlah orang (jika hadir)
          <Select
            className={s.input}
            name="pax"
            defaultValue={String(r.pax || 1)}
            options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} orang` }))}
          />
        </label>
      </div>
      <label className={s.label}>
        Ucapan
        <textarea className={s.input} name="message" defaultValue={r.message} maxLength={1000} rows={4} />
      </label>
      <div className={s.actions}>
        <SubmitButton className={s.buttonSmall} pendingText="Menyimpan…">
          Simpan perubahan
        </SubmitButton>
        {/* data-close: ditangani modal.jsx, menutup modal tanpa mengirim form. */}
        <button type="button" data-close className={s.reset}>
          Batal
        </button>
      </div>
    </form>
  );
}
