// Daftar template undangan cetak (dipakai halaman /admin/cetak dan menu Template Undangan Cetak di admin).
// Template dipilih lewat ?template=; tanpa parameter atau nomor tak dikenal = template 1.
export const PRINT_TEMPLATES = [
  { id: "1", label: "Template 1 – Hijau Joglo (1 halaman A4)" },
  { id: "2", label: "Template 2 – Booklet 4 halaman (A4 bolak-balik, dilipat)" },
] as const;

export type PrintTemplateId = (typeof PRINT_TEMPLATES)[number]["id"];

export const printTemplateId = (v?: string | null): PrintTemplateId =>
  PRINT_TEMPLATES.find((t) => t.id === v)?.id ?? PRINT_TEMPLATES[0].id;

// Batas tamu per halaman cetak (cetak banyak sekaligus), agar link & halaman tidak terlalu berat.
export const MAX_BATCH = 100;
