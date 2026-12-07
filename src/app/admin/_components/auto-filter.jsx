"use client";

// Formulir filter yang langsung diterapkan: memilih status / tanggal langsung memfilter,
// kotak pencarian diterapkan saat Enter atau saat pindah dari kotak itu.
// Memakai next/form agar pindah halaman tanpa memuat ulang seluruh halaman.
import Form from "next/form";
import { useEffect, useRef } from "react";

export default function AutoFilter({ className, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const onChange = (e) => {
      const form = e.target.form;
      if (form && e.target.name) form.requestSubmit();
    };
    box.addEventListener("change", onChange);
    return () => box.removeEventListener("change", onChange);
  }, []);
  return (
    <div ref={ref} style={{ display: "contents" }}>
      <Form action="/admin" className={className}>
        {children}
        {/* Agar Enter di kotak pencarian tetap mengirim formulir. */}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </Form>
    </div>
  );
}
