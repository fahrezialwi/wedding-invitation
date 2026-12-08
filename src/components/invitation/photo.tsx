"use client";

import { type ImgHTMLAttributes, useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type PhotoState = "empty" | "loading" | "ready" | "error";
type PhotoProps = ImgHTMLAttributes<HTMLImageElement> & {
  // Tersembunyi sampai selesai dimuat (bingkainya menampilkan spinner photo-spinner).
  fade?: boolean;
  // Foto contoh diwarnai ulang ke nuansa zaitun (filter #sample-green di IconSprite).
  sample?: boolean;
};

// <img> yang menandai status muatnya lewat data-photo-state.
export function Photo({ fade = true, sample, className, ...props }: PhotoProps) {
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
  return (
    // eslint-disable-next-line jsx-a11y/alt-text
    <img
      ref={ref}
      {...props}
      className={cn(fade && "not-data-[photo-state=ready]:opacity-0", sample && "[filter:url(#sample-green)]", className) || undefined}
      data-photo-state={state}
      onLoad={update}
      onError={update}
    />
  );
}
