import Link from "next/link";
import {
  Youtube,
  Globe,
  Film,
  Music,
  ShieldCheck,
  Infinity as InfinityIcon,
  HardDriveDownload,
  UserPlus,
  KeyRound,
  LogIn,
  Download,
  Zap,
  BadgeCheck,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WhatsAppWidget } from "@/components/WhatsAppWidget";

const FEATURES = [
  {
    icon: Globe,
    title: "Multi-sites",
    description:
      "YouTube, Facebook, TikTok, Instagram, X et des milliers d'autres sites supportés par yt-dlp.",
    accent: "text-sky-400",
    bg: "bg-sky-500/10 border-sky-500/30",
  },
  {
    icon: Film,
    title: "Jusqu'en 8K",
    description:
      "Vidéos 1080p, 4K, 8K, lives et podcasts de 10h — sans limite de poids ni de durée.",
    accent: "text-rose-400",
    bg: "bg-rose-500/10 border-rose-500/30",
  },
  {
    icon: Music,
    title: "Conversion MP3",
    description:
      "Extrayez la piste audio de vos fichiers MPEG, MP4, MKV en MP3 haute qualité.",
    accent: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/30",
  },
  {
    icon: HardDriveDownload,
    title: "100% local",
    description:
      "Téléchargement direct sur votre disque, streaming sans limite, aucune donnée envoyée.",
    accent: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/30",
  },
];

const STEPS = [
  {
    icon: UserPlus,
    step: "01",
    title: "Créez votre compte gratuit",
    description:
      "Cliquez sur « Créer un compte », choisissez un nom d'utilisateur et un mot de passe. C'est instantané et sans engagement.",
  },
  {
    icon: KeyRound,
    step: "02",
    title: "Confirmez votre identité",
    description:
      "Votre session est créée automatiquement. Le premier compte devient administrateur de la plateforme.",
  },
  {
    icon: LogIn,
    step: "03",
    title: "Connectez-vous",
    description:
      "Accédez à votre espace personnel : tableau de bord, historique et téléchargements illimités.",
  },
  {
    icon: Download,
    step: "04",
    title: "Téléchargez gratuitement",
    description:
      "Collez n'importe quel lien vidéo, choisissez la qualité et lancez le téléchargement en un clic.",
  },
];

export default function LandingPage() {
  return (
    <main className="flex-1 w-full">
      {/* ===== Navbar ===== */}
      <nav className="sticky top-0 z-40 border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-red-700 flex items-center justify-center shadow-lg shadow-rose-900/40 group-hover:scale-105 transition-transform">
              <Youtube className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-white">
              MaxTube
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="px-3.5 py-2 rounded-xl text-sm font-medium text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              Connexion
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-sm font-semibold text-white shadow-lg shadow-rose-900/30 transition-all"
            >
              Créer un compte
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </nav>

      {/* ===== Hero ===== */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(225,29,72,0.15),transparent_55%)] pointer-events-none" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-14 sm:pt-24 sm:pb-20 text-center space-y-7">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs text-zinc-300">
            <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />
            Téléchargement multi-sites — 100% gratuit avec un compte
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Téléchargez n&apos;importe quelle vidéo,{" "}
            <span className="bg-gradient-to-r from-rose-400 via-red-400 to-orange-400 bg-clip-text text-transparent">
              sans limite
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-zinc-400 leading-relaxed">
            YouTube, Facebook, TikTok, Instagram et des milliers d&apos;autres
            sites. Vidéos 4K/8K, lives, podcasts de 10h et conversion MP3 —
            directement sur votre disque, sans compte premium ni publicité.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-base font-bold text-white shadow-xl shadow-rose-900/40 transition-all hover:scale-[1.02]"
            >
              <Zap className="w-5 h-5" />
              Commencer gratuitement
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-base font-semibold text-zinc-200 transition-all"
            >
              J&apos;ai déjà un compte
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-4 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800">
              <InfinityIcon className="w-3.5 h-3.5 text-rose-400" />
              Sans limite de taille
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              100% local & privé
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800">
              <Music className="w-3.5 h-3.5 text-amber-400" />
              Audio MP3 / WAV / OPUS
            </span>
          </div>
        </div>
      </section>

      {/* ===== Features ===== */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="text-center space-y-3 mb-12">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
            Tout ce qu&apos;il vous faut
          </h2>
          <p className="text-zinc-400 max-w-xl mx-auto">
            Une plateforme complète de téléchargement et de conversion,
            propulsée par yt-dlp et FFmpeg.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="group rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-6 hover:border-zinc-700 hover:bg-zinc-900/90 transition-all hover:-translate-y-1"
            >
              <div
                className={`w-12 h-12 rounded-xl border flex items-center justify-center mb-4 ${f.bg}`}
              >
                <f.icon className={`w-6 h-6 ${f.accent}`} />
              </div>
              <h3 className="text-base font-bold text-white mb-2">
                {f.title}
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                {f.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== Steps ===== */}
      <section className="border-y border-zinc-800/60 bg-zinc-900/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="text-center space-y-3 mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
              Comment créer votre compte
            </h2>
            <p className="text-zinc-400 max-w-xl mx-auto">
              Quatre étapes simples pour débloquer tous les téléchargements
              gratuits.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {STEPS.map((s) => (
              <div
                key={s.step}
                className="relative rounded-2xl border border-zinc-800/80 bg-zinc-950/60 p-6 overflow-hidden"
              >
                <span className="absolute top-4 right-5 text-4xl font-extrabold text-zinc-800/80 select-none">
                  {s.step}
                </span>
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-600 to-red-700 flex items-center justify-center mb-4 shadow-lg shadow-rose-900/30">
                  <s.icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-base font-bold text-white mb-2 pr-8">
                  {s.title}
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  {s.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-base font-bold text-white shadow-xl shadow-rose-900/40 transition-all hover:scale-[1.02]"
            >
              Créer mon compte gratuit
              <ArrowRight className="w-5 h-5" />
            </Link>
            <p className="mt-3 text-xs text-zinc-500">
              Gratuit pour toujours — aucune carte bancaire requise.
            </p>
          </div>
        </div>
      </section>

      {/* ===== Trust strip ===== */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="rounded-3xl border border-zinc-800/80 bg-gradient-to-br from-zinc-900/80 to-zinc-950 p-8 sm:p-10 flex flex-col sm:flex-row items-center gap-6 justify-between">
          <div className="space-y-2 text-center sm:text-left">
            <h2 className="text-2xl font-extrabold text-white">
              Prêt à télécharger ?
            </h2>
            <p className="text-sm text-zinc-400 max-w-md">
              Rejoignez la plateforme : compte gratuit en 30 secondes,
              téléchargements illimités à vie.
            </p>
          </div>
          <div className="flex flex-col items-center gap-2 shrink-0">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-white text-zinc-950 hover:bg-zinc-200 text-base font-bold transition-all"
            >
              <UserPlus className="w-5 h-5" />
              Créer un compte
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Aucune carte requise
            </span>
          </div>
        </div>
      </section>

      {/* ===== Footer ===== */}
      <footer className="border-t border-zinc-800/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <p>MaxTube — Téléchargement & conversion 100% locaux.</p>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-zinc-300 transition-colors">
              Connexion
            </Link>
            <Link href="/register" className="hover:text-zinc-300 transition-colors">
              Inscription
            </Link>
            <Link href="/admin" className="hover:text-zinc-300 transition-colors">
              Admin
            </Link>
          </div>
        </div>
      </footer>

      <WhatsAppWidget />
    </main>
  );
}
