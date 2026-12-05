import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { Youtube, AlertCircle } from "lucide-react";

export const metadata = {
  title: "Connexion — MaxTube",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex-1 w-full flex flex-col items-center justify-center px-4 py-12 gap-8">
      <Link href="/" className="flex items-center gap-3 group">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 to-red-700 flex items-center justify-center shadow-lg shadow-rose-900/40 group-hover:scale-105 transition-transform">
          <Youtube className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            MaxTube
          </h1>
          <p className="text-xs text-zinc-400">Téléchargement illimité en local</p>
        </div>
      </Link>

      <div className="text-center space-y-1">
        <h2 className="text-xl font-bold text-white">Bon retour</h2>
        <p className="text-sm text-zinc-400">
          Connectez-vous pour continuer à télécharger.
        </p>
      </div>

      {error && (
        <p className="w-full max-w-sm text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {error}
        </p>
      )}

      <AuthForm mode="login" />
    </main>
  );
}
