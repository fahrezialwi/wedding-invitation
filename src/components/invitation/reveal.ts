"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useInvitation } from "@/components/invitation/context";

// Elemen muncul perlahan saat masuk layar. Satu hook boleh dipasang di beberapa elemen:
// semuanya muncul serentak begitu salah satunya terlihat (mis. judul + formulir RSVP).
export function useReveal(): [string, (el: Element | null) => void] {
  const { preview } = useInvitation();
  const [visible, setVisible] = useState(false);
  const observer = useRef<IntersectionObserver | null>(null);
  const pending = useRef(new Set<Element>());

  const ref = useCallback((el: Element | null) => {
    if (!el) return;
    pending.current.add(el);
    observer.current?.observe(el);
  }, []);

  useEffect(() => {
    if (visible || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (items) => {
        if (items.some((i) => i.isIntersecting)) setVisible(true);
      },
      { threshold: 0.08 },
    );
    observer.current = io;
    pending.current.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      observer.current = null;
    };
  }, [visible]);

  return [visible || preview ? "reveal visible" : "reveal", ref];
}
