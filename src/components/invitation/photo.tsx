"use client";

import { type ImgHTMLAttributes, useCallback, useEffect, useRef, useState } from "react";

type PhotoState = "empty" | "loading" | "ready" | "error";

// <img> yang menandai status muatnya (data-photo-state): foto tampil pudar-masuk setelah siap,
// dan kotaknya berkilau selama memuat.
export function Photo(props: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<PhotoState>();
  const update = useCallback(() => {
    const img = ref.current;
    if (!img) return;
    if (!img.getAttribute("src")) setState("empty");
    else if (img.complete) setState(img.naturalWidth > 0 ? "ready" : "error");
    else setState("loading");
  }, []);
  // Foto bisa selesai dimuat sebelum React aktif; cek ulang setelah tampil & saat src berganti.
  useEffect(update, [props.src, update]);
  // eslint-disable-next-line jsx-a11y/alt-text
  return <img ref={ref} {...props} data-photo-state={state} onLoad={update} onError={update} />;
}
