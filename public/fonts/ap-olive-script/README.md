# AP Olive Script

Font display kaligrafi untuk nama pasangan, terinspirasi monogram AP. Ini adalah font turunan Pinyon Script, bukan rekonstruksi persis atau alfabet baru yang digambar seluruhnya dari gambar AP.

Perubahan: kemiringan seluruh outline dibuat lebih tegak, sidebearing dan titik penempatan aksen disesuaikan, hint lama dihapus, nama keluarga font baru. Kerning, ligature, dan seluruh karakter bawaan dipertahankan.

- APOliveScript-Regular.ttf: instal di Windows/macOS atau aplikasi desain.
- APOliveScript-Regular.woff2: untuk web.
- specimen.html: pratinjau alfabet dan area mengetik; buka bersama file font pada folder ini.
- OFL.txt: lisensi SIL Open Font License 1.1, berlaku juga pada font turunan ini.
- font-validation.json: pemeriksaan cakupan dan format.

Mencakup A–Z, a–z, angka, tanda baca, serta Latin beraksen. Tidak mencakup semua aksara dunia. Daun dan hati tetap merupakan gambar logo, bukan bagian setiap huruf.

Dasar: https://github.com/SorkinType/Pinyon — Copyright 2022 The PinyonScript Project Authors. Outline asal bukan karya baru yang dibuat untuk proyek ini. Penyesuaian lokal untuk Alwi & Pipit, 2026.

Sumber aset dasar dalam proyek: public/assets/3683830e3bb3f1a2.ttf.
Sumber build: scripts/build-olive-font.py (dibundel terpisah dari dependensi runtime).


Versi 1.100: uppercase A mengikuti kontur monogram AP, A beraksen dibangun ulang, dan sidebearing ampersand diperkecil. CSS nama pasangan memakai word-spacing: -0.1em.

Versi 1.200: tersedia Regular 400 dan Bold 700 dengan outline tebal asli. Huruf z dan z beraksen memakai bentuk baseline tanpa ekor panjang. File Bold tersedia dalam TTF dan WOFF2.
