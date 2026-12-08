"use client";

import { createContext, useContext } from "react";
import type { Guest, WeddingConfig } from "@/lib/invitation/config";
import type { Soundtrack } from "@/components/invitation/soundtrack";

// ?preview=cover|acara|mempelai|rsvp: tampilan diam untuk gambar pratinjau (tanpa animasi).
export const PREVIEW_MODES = ["cover", "acara", "mempelai", "rsvp"] as const;
export type PreviewMode = (typeof PREVIEW_MODES)[number] | null;

export type InvitationState = {
  config: WeddingConfig;
  guest: Guest;
  preview: PreviewMode;
  // Tamu sudah menekan "Buka Undangan".
  opened: boolean;
  // Isi undangan aktif (sudah dibuka, atau mode pratinjau selain sampul).
  active: boolean;
  toast: (message: string) => void;
  soundtrack: Soundtrack;
  openPhoto: (index: number) => void;
  openVideo: () => void;
  // Iframe YouTube (live & video galeri) yang statusnya dipantau.
  embedRef: (frame: HTMLIFrameElement | null) => void;
};

const Ctx = createContext<InvitationState | null>(null);
export const InvitationProvider = Ctx.Provider;

export function useInvitation(): InvitationState {
  const value = useContext(Ctx);
  if (!value) throw new Error("useInvitation harus di dalam <InvitationProvider>");
  return value;
}
