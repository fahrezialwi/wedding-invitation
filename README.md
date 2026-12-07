# Undangan Alwi & Pipit — Olive

Proyek Next.js App Router hasil migrasi HTML Olive. Desain, musik YouTube/MP3, video pembuka, galeri, kalender, RSVP lokal, dan photobooth dipertahankan.

## Pengembangan

Gunakan Node.js 20.9 atau lebih baru.

```powershell
npm install
npm run dev
```

Buka http://127.0.0.1:3147 setelah menjalankan npm run dev. Port pengembangan ditetapkan ke 3147 karena port 3000 dipakai aplikasi lain. Nama tamu: /?to=Bapak%20Budi. Panel personalisasi: /?edit=1. Pratinjau: /?preview=cover, /?preview=mempelai, /?preview=acara, /?preview=rsvp.

## Struktur

- src/app: halaman App Router, metadata, dan CSS.
- src/app/admin: halaman admin. page.jsx hanya memilih tab; isi tiap tab di _tabs/, komponen di _components/, query & helper di _lib/ (folder berawalan _ tidak menjadi route).
- src/components/invitation: tampilan React undangan dan controller interaksi.
- src/lib/invitation-runtime.js: interaksi template dengan pembersihan listener, timer, observer, kamera, dan pemutar.
- src/config/wedding.json: konten undangan, tautan, jadwal WIB, dan referensi foto.
- Import memakai alias @/ (= src/, diatur di jsconfig.json).
- public/assets: gambar, font, dan video yang diekstrak dari HTML.
- olive-musik-diperbaiki.html: arsip sumber asli.

## Mengubah isi

Edit src/config/wedding.json lalu build/deploy ulang. Panel personalisasi mengubah pratinjau sesi ini; tombol Unduh konfigurasi mengekspor JSON untuk mengganti file konfigurasi tersebut. Panel tidak menulis ke server. Berkas foto/musik dari panel dapat berupa data URL. Untuk penggunaan produksi, simpan berkas besar di public/assets dan isi konfigurasi dengan path /assets/nama-berkas.

RSVP dan ucapan masih memakai localStorage pada masing-masing perangkat, belum database bersama. WhatsApp memerlukan nomor penerima dalam konfigurasi. Musik YouTube memerlukan internet dan dapat meminta ketukan tambahan. Kamera memerlukan HTTPS atau localhost serta izin browser. Data pasangan, lokasi, foto contoh, dan jadwal awal perlu disesuaikan sebelum undangan dibagikan.

## Build dan Vercel

```powershell
npm run build
npm start
```

Impor repository ke Vercel, pilih framework Next.js, dan gunakan root proyek ini. Build command: npm run build. Output directory: bawaan Next.js (tidak perlu diisi). Belum membutuhkan environment variable. Belum dilakukan deployment.

## Referensi sumber

Template mengacu pada https://web.galeriundanganofficial.com/art-rsvpkit-jawa-biru-3/ sebagaimana tercatat pada HTML asal. Ilustrasi hijau, video, font, dan foto contoh dipertahankan dari berkas sumber pengguna.
