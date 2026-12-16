import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted (SIL OFL 1.1, latin subset) so builds never depend on fetching Google Fonts.
const archivo = localFont({ src: "./fonts/Archivo.woff2", weight: "400 800", variable: "--font-archivo", display: "swap" });
const patrick = localFont({ src: "./fonts/PatrickHand.woff2", weight: "400", variable: "--font-patrick", display: "swap" });
const jetbrains = localFont({ src: "./fonts/JetBrainsMono.woff2", weight: "400 700", variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "LANDED — see where your cash lands before you sign the MOQ",
  description: "A first-production-run cash agent for consumer-brand founders. The agent does the arithmetic and the sourcing; the founder makes every call.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${patrick.variable} ${jetbrains.variable}`}>
      <body>{children}</body>
    </html>
  );
}
