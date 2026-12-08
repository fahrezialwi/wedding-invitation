import Module, { createRequire } from "node:module";
import { defineConfig, globalIgnores } from "eslint/config";

// typescript-eslint belum mendukung TypeScript 7 (yang dipakai proyek ini),
// jadi khusus untuk ESLint, `require("typescript")` diarahkan ke TS 6 yang
// dipasang berdampingan (@typescript/typescript6). Build & `tsc` tetap TS 7.
// Hapus blok ini begitu typescript-eslint mendukung TS 7.
const ts6 = createRequire(import.meta.url).resolve("@typescript/typescript6");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  return request === "typescript"
    ? ts6
    : resolve.call(this, request, ...rest);
};

const { default: nextVitals } = await import("eslint-config-next/core-web-vitals");
const { default: nextTs } = await import("eslint-config-next/typescript");

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Foto memakai <img> biasa (komponen Photo: efek pudar & lingkaran loading sendiri);
      // next/image akan mengubah tampilan & cara pemuatannya.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
