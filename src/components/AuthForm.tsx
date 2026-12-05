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
