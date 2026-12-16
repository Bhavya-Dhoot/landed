"use client";
import dynamic from "next/dynamic";
export const JudgeLoader = dynamic(() => import("./Judge").then((m) => m.Judge), { ssr: false, loading: () => <div className="p-10 kicker">Loading…</div> });
