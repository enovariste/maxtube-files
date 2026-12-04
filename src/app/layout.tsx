import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MaxTube — Téléchargeur vidéo multi-sites illimité en local",
  description:
    "Téléchargez des vidéos depuis YouTube, Facebook, TikTok, Instagram et des milliers d'autres sites supportés par yt-dlp (1080p, 4K, 8K, audio MP3/M4A/WAV), quelle que soit leur taille, en local.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 selection:bg-rose-500/30 selection:text-rose-200">
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{if(localStorage.getItem("maxtube.theme")==="light"){document.documentElement.classList.add("light")}}catch(e){}',
          }}
        />
        {children}
      </body>
    </html>
  );
}
