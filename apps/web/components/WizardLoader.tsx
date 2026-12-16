"use client";
import dynamic from "next/dynamic";

// The run lives in localStorage, so the wizard renders client-side only (no hydration mismatch).
export const WizardLoader = dynamic(() => import("./Wizard").then((m) => m.Wizard), {
  ssr: false,
  loading: () => <div className="p-10 kicker">Loading LANDED…</div>,
});
