import type { Metadata } from "next";
import { Archivo, JetBrains_Mono, Patrick_Hand } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], weight: ["400", "500", "700", "800"], variable: "--font-archivo" });
const patrick = Patrick_Hand({ subsets: ["latin"], weight: "400", variable: "--font-patrick" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-jetbrains" });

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
