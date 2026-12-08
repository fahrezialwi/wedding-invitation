import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

// Nilai yang hanya ada di browser (alamat halaman, jam, pengaturan perangkat).
// Saat render di server & hidrasi dipakai `serverValue`, lalu React langsung render ulang
// dengan nilai dari browser — tanpa setState di useEffect dan tanpa beda hidrasi.
// `read` harus mengembalikan nilai primitif (string/boolean/angka) agar stabil.
export function useClientValue<T extends string | number | boolean | null>(read: () => T, serverValue: T): T {
  return useSyncExternalStore(noSubscribe, read, () => serverValue);
}

// true setelah halaman hidup di browser.
export const useHydrated = () => useClientValue(() => true, false);
