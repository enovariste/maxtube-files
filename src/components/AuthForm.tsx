"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, User as UserIcon, Mail } from "lucide-react";

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegister = mode === "register";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password,
          ...(isRegister && email.trim() ? { email: email.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Une erreur est survenue.");
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-sm rounded-3xl border border-zinc-800 bg-zinc-900/70 backdrop-blur-md p-6 sm:p-8 space-y-4 shadow-2xl shadow-black/50"
    >
      <div className="space-y-1.5">
        <label
          htmlFor="auth-username"
          className="text-xs font-medium text-zinc-400"
        >
          Nom d&apos;utilisateur
        </label>
        <div className="relative">
          <UserIcon className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="auth-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            minLength={3}
            autoComplete="username"
            placeholder="ex. monpseudo"
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-rose-500/60"
          />
        </div>
      </div>

      {isRegister && (
        <div className="space-y-1.5">
          <label
            htmlFor="auth-email"
            className="text-xs font-medium text-zinc-400"
          >
            E-mail <span className="text-zinc-600">(optionnel)</span>
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="vous@exemple.com"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-rose-500/60"
            />
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="auth-password"
          className="text-xs font-medium text-zinc-400"
        >
          Mot de passe
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="auth-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={isRegister ? 6 : 1}
            autoComplete={isRegister ? "new-password" : "current-password"}
            placeholder={isRegister ? "6 caractères minimum" : "••••••••"}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-rose-500/60"
          />
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-sm font-semibold text-white shadow-lg shadow-rose-900/30 transition-all disabled:opacity-60 cursor-pointer"
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        {isRegister ? "Créer mon compte gratuit" : "Se connecter"}
      </button>

      {/* Google OAuth */}
      <div className="relative py-1">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-zinc-800" />
        </div>
        <div className="relative flex justify-center">
          <span className="px-3 bg-zinc-900/70 text-[10px] uppercase tracking-wider text-zinc-500">
            ou
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          window.location.href = "/api/auth/google";
        }}
        className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-white hover:bg-zinc-100 text-sm font-semibold text-zinc-800 border border-zinc-200 transition-all cursor-pointer"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        Continuer avec Google
      </button>

      <p className="text-center text-xs text-zinc-500">
        {isRegister ? (
          <>
            Déjà un compte ?{" "}
            <a href="/login" className="text-rose-400 hover:text-rose-300">
              Se connecter
            </a>
          </>
        ) : (
          <>
            Pas encore de compte ?{" "}
            <a href="/register" className="text-rose-400 hover:text-rose-300">
              Créer un compte gratuit
            </a>
          </>
        )}
      </p>
    </form>
  );
}
