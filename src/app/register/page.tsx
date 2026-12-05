import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { Youtube } from "lucide-react";

export const metadata = {
  title: "Créer un compte — MaxTube",
};

export default function RegisterPage() {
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
        <h2 className="text-xl font-bold text-white">
          Créez votre compte gratuit
        </h2>
        <p className="text-sm text-zinc-400">
          Accédez immédiatement à tous les téléchargements, sans limite.
        </p>
      </div>

      <AuthForm mode="register" />
    </main>
  );
}
