// Template pesan undangan WhatsApp. Ubah teks di sini bila ingin mengganti kalimatnya.
// {sapaan} = nama di sapaan (mis. "Irfan Rahmadi dan Keluarga"), {link} = link undangan per tamu.
export const WA_TEMPLATE = `Kepada Yth, {sapaan}

Assalamualaikum warrahmatullahi wabarakatuh,

Tanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Sdr/i untuk hadir di acara pernikahan kami yang akan diselenggarakan pada:

🗓️ Minggu, 20 Desember 2026
⏰ 10.00 - Selesai
📍 Kediaman Mempelai Wanita (Banjarnegara, Jawa Tengah)

Detail lengkap mengenai informasi acara dapat diakses melalui undangan digital berikut:

{link}

Merupakan sebuah kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Sdr/i berkenan untuk hadir dan memberikan doa restu.

Mohon maaf perihal undangan hanya dibagikan melalui pesan ini.

Terima kasih banyak atas perhatiannya.
Wassalamualaikum warrahmatullah wabarakatuh.

Kami yang berbahagia,
Pipit & Alwi`;

// Link per tamu, format sama seperti contoh: https://dipinangalwi.com/?to=Irfan+Rahmadi
export const inviteLink = (base, name, param = "to") =>
  `${base}/?${new URLSearchParams({ [param === "kepada" ? "kepada" : "to"]: name.trim() })}`;

// Pesan pengingat untuk penerima yang belum RSVP. {nama} = nama di link, {link} = link undangannya.
export const REMINDER_TEMPLATE = `Assalamualaikum {nama} 🙏

Sekadar mengingatkan, kami sangat menantikan konfirmasi kehadiran serta doa dan ucapan untuk pernikahan kami pada Minggu, 20 Desember 2026.

Cukup buka undangan berikut, nama dan ucapan sudah terisi, tinggal tekan Kirim:
{link}

Terima kasih banyak 🤍
Pipit & Alwi`;

export const reminderMessage = (nama, link) =>
  REMINDER_TEMPLATE.replaceAll("{nama}", nama.trim()).replace("{link}", link);

// Salin teks ke clipboard (dengan cadangan untuk browser lama / non-HTTPS).
export async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const t = document.createElement("textarea");
    t.value = value;
    document.body.append(t);
    t.select();
    document.execCommand("copy");
    t.remove();
  }
}

export const waMessage = (sapaan, link) =>
  WA_TEMPLATE.replace("{sapaan}", sapaan.trim()).replace("{link}", link);

// Nomor WhatsApp ke format 62xxxx untuk wa.me.
export const waPhone = (v) => {
  let d = String(v ?? "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return d.slice(0, 16);
};

export const waUrl = (phone, text) =>
  `https://wa.me/${waPhone(phone)}?text=${encodeURIComponent(text)}`;
