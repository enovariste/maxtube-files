import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MaxTube — Téléchargeur YouTube illimité en local",
  description:
    "Téléchargez toutes sortes de vidéos YouTube (Shorts, 1080p, 4K, 8K, vidéos longues, audio MP3/M4A/WAV) quelle que soit leur taille et enregistrez-les en local.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 selection:bg-rose-500/30 selection:text-rose-200">
        {children}
      </body>
    </html>
  );
}
