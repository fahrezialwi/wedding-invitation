"use client";

// Tombol kirim formulir yang meminta konfirmasi dulu (untuk aksi hapus).
export default function ConfirmButton({ message, className, children, title }) {
  return (
    <button
      className={className}
      title={title}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
