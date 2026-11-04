"use client";

import { useEffect } from "react";
import { initializeInvitation } from "../lib/invitation-runtime";

export default function InvitationController() {
  useEffect(() => initializeInvitation(), []);
  return null;
}
