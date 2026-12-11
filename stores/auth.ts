"use client";

import { create } from "zustand";

export type AuthStage = "phone" | "otp" | "done";

interface AuthState {
  phone: string | null;
  stage: AuthStage;
  setPhone: (phone: string) => void;
  setStage: (stage: AuthStage) => void;
  reset: () => void;
}

/** Ephemeral auth-flow state (OTP steps) — session token lives in the backend httpOnly cookie */
export const useAuthStore = create<AuthState>((set) => ({
  phone: null,
  stage: "phone",
  setPhone: (phone) => set({ phone }),
  setStage: (stage) => set({ stage }),
  reset: () => set({ phone: null, stage: "phone" }),
}));
